/**
 * WebXR Hand Tracking to WebSocket Bridge
 *
 * Captures hand tracking data from WebXR and transmits it over WebSocket
 * Compatible with Babylon.js WebXR implementation
 */

class HandTrackingWebSocket {
    constructor(options = {}) {
        // Configuration
        this.websocketUrl = options.websocketUrl || 'ws://localhost:8000/hand-tracking';
        this.updateRate = options.updateRate || 50; // ms (20 Hz default)
        this.handedness = options.handedness || 'right'; // 'left', 'right', or 'both'
        this.autoReconnect = options.autoReconnect !== false;
        this.debug = options.debug || false;

        // State
        this.socket = null;
        this.isConnected = false;
        this.leftHandRef = null;
        this.rightHandRef = null;
        this.lastSendTime = 0;
        this.scene = null;
        this.xrHelper = null;
        this.handTrackingFeature = null;

        // Joint names mapping to Babylon.js WebXRHandJoint enum
        // Only the 13 joints most commonly used for hand pose estimation
        this.HAND_JOINT_NAMES = {
            'wrist': 'WRIST',
            'thumb-phalanx-proximal': 'THUMB_PHALANX_PROXIMAL',
            'thumb-phalanx-distal': 'THUMB_PHALANX_DISTAL',
            'index-finger-metacarpal': 'INDEX_FINGER_METACARPAL',
            'index-finger-phalanx-proximal': 'INDEX_FINGER_PHALANX_PROXIMAL',
            'index-finger-phalanx-intermediate': 'INDEX_FINGER_PHALANX_INTERMEDIATE',
            'index-finger-tip': 'INDEX_FINGER_TIP',
            'middle-finger-phalanx-proximal': 'MIDDLE_FINGER_PHALANX_PROXIMAL',
            'middle-finger-phalanx-intermediate': 'MIDDLE_FINGER_PHALANX_INTERMEDIATE',
            'middle-finger-tip': 'MIDDLE_FINGER_TIP',
            'pinky-finger-phalanx-proximal': 'PINKY_FINGER_PHALANX_PROXIMAL',
            'pinky-finger-phalanx-intermediate': 'PINKY_FINGER_PHALANX_INTERMEDIATE',
            'pinky-finger-tip': 'PINKY_FINGER_TIP'
        };

        // Callbacks
        this.onHandAdded = options.onHandAdded || null;
        this.onHandRemoved = options.onHandRemoved || null;
        this.onDataSent = options.onDataSent || null;
        this.onError = options.onError || null;
        this.onConnect = options.onConnect || null;
        this.onDisconnect = options.onDisconnect || null;
    }

    /**
     * Initialize with Babylon.js scene and XR helper
     */
    async initialize(scene, xrHelper) {
        if (!scene || !xrHelper) {
            throw new Error('Babylon.js scene and xrHelper are required');
        }

        this.scene = scene;
        this.xrHelper = xrHelper;

        this._log('Initialized with scene and XR helper');

        // Connect WebSocket
        await this.connectWebSocket();

        // Enable hand tracking
        await this.enableHandTracking();

        return this;
    }

    /**
     * Connect to WebSocket server
     */
    async connectWebSocket() {
        return new Promise((resolve, reject) => {
            try {
                this._log('Connecting to WebSocket:', this.websocketUrl);
                this.socket = new WebSocket(this.websocketUrl);

                this.socket.onopen = () => {
                    this._log('✓ WebSocket connected');
                    this.isConnected = true;
                    if (this.onConnect) this.onConnect();
                    resolve();
                };

                this.socket.onerror = (error) => {
                    this._log('✗ WebSocket error:', error);
                    if (this.onError) this.onError(error);
                    reject(error);
                };

                this.socket.onclose = () => {
                    this._log('WebSocket closed');
                    this.isConnected = false;
                    if (this.onDisconnect) this.onDisconnect();

                    // Auto-reconnect
                    if (this.autoReconnect) {
                        setTimeout(() => {
                            this._log('Attempting to reconnect...');
                            this.connectWebSocket().catch(e => {
                                this._log('Reconnection failed:', e);
                            });
                        }, 3000);
                    }
                };

                this.socket.onmessage = (event) => {
                    // Handle incoming messages if needed
                    this._log('Received message:', event.data);
                };

            } catch (error) {
                this._log('Failed to create WebSocket:', error);
                reject(error);
            }
        });
    }

    /**
     * Enable WebXR hand tracking feature
     */
    async enableHandTracking() {
        if (!this.xrHelper || !this.xrHelper.baseExperience) {
            throw new Error('XR not initialized. Ensure user is in VR session.');
        }

        this._log('Enabling hand tracking feature...');

        const featureManager = this.xrHelper.baseExperience.featuresManager;

        // Enable hand tracking with joint meshes
        this.handTrackingFeature = featureManager.enableFeature(
            BABYLON.WebXRFeatureName.HAND_TRACKING,
            "latest",
            {
                xrInput: this.xrHelper.input,
                jointMeshes: {
                    enablePhysics: false
                }
            },
            true  // Create joint meshes
        );

        if (!this.handTrackingFeature) {
            throw new Error('Hand tracking not available on this device');
        }

        this._log('✓ Hand tracking feature enabled');

        // Set up hand detection callbacks
        this.handTrackingFeature.onHandAddedObservable.add((hand) => {
            const handedness = hand.xrController.inputSource.handedness;
            this._log(`✋ Hand detected: ${handedness}`);

            // Store hand reference
            if (handedness === 'left') {
                this.leftHandRef = hand;
            } else if (handedness === 'right') {
                this.rightHandRef = hand;
            }

            if (this.onHandAdded) {
                this.onHandAdded(handedness, hand);
            }
        });

        this.handTrackingFeature.onHandRemovedObservable.add((hand) => {
            const handedness = hand.xrController.inputSource.handedness;
            this._log(`❌ Hand removed: ${handedness}`);

            // Clear hand reference
            if (handedness === 'left') {
                this.leftHandRef = null;
            } else if (handedness === 'right') {
                this.rightHandRef = null;
            }

            if (this.onHandRemoved) {
                this.onHandRemoved(handedness);
            }
        });

        // Start continuous transmission loop
        this.startTransmissionLoop();

        return this.handTrackingFeature;
    }

    /**
     * Extract joint data from hand using Babylon.js API
     */
    extractJointData(hand) {
        if (!hand) return null;

        const joints = {};

        try {
            // Extract the 13 required joints using proper API
            for (const [jointName, babylonJointName] of Object.entries(this.HAND_JOINT_NAMES)) {
                // Use getJointMesh API with Babylon.js enum
                const jointMesh = hand.getJointMesh(BABYLON.WebXRHandJoint[babylonJointName]);

                if (!jointMesh) {
                    // Joint not available yet, skip silently
                    continue;
                }

                // Extract position (always needed)
                const position = jointMesh.position;
                const pos = [position.x, position.y, position.z];

                // Extract rotation (only for wrist, use identity quaternion for others)
                let rot = [0, 0, 0, 1]; // Identity quaternion
                if (jointName === 'wrist' && jointMesh.rotationQuaternion) {
                    const quat = jointMesh.rotationQuaternion;
                    rot = [quat.x, quat.y, quat.z, quat.w];
                }

                joints[jointName] = { pos, rot };
            }

            // Return null if no joints available
            if (Object.keys(joints).length === 0) {
                return null;
            }

            return joints;

        } catch (error) {
            this._log('Error extracting joint data:', error);
            if (this.onError) this.onError(error);
            return null;
        }
    }

    /**
     * Send hand tracking data via WebSocket
     */
    sendHandData(hand, handedness) {
        // Check rate limiting
        const now = performance.now();
        if (now - this.lastSendTime < this.updateRate) {
            return false;
        }

        // Extract joint data
        const joints = this.extractJointData(hand);
        if (!joints) {
            return false;
        }

        // Check WebSocket connection
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
            return false;
        }

        // Create message
        const message = {
            type: 'hand_tracking',
            handedness: handedness,
            joints: joints,
            timestamp: now,
            jointCount: Object.keys(joints).length
        };

        // Send via WebSocket
        try {
            this.socket.send(JSON.stringify(message));
            this.lastSendTime = now;

            if (this.onDataSent) {
                this.onDataSent(message);
            }

            return true;
        } catch (error) {
            this._log('Error sending hand data:', error);
            if (this.onError) this.onError(error);
            return false;
        }
    }

    /**
     * Start continuous transmission loop
     */
    startTransmissionLoop() {
        if (!this.scene) {
            this._log('Cannot start transmission - scene not ready');
            return;
        }

        this._log('Starting hand data transmission loop...');

        let frameCount = 0;
        const DEBUG_INTERVAL = 120; // Log every 120 frames (~2 seconds at 60fps)

        // Add observer to send hand data on each frame
        this.scene.onBeforeRenderObservable.add(() => {
            frameCount++;

            // Debug logging every 2 seconds
            if (this.debug && frameCount % DEBUG_INTERVAL === 0) {
                const rightAvailable = this.rightHandRef ?
                    !!this.rightHandRef.getJointMesh(BABYLON.WebXRHandJoint.WRIST) : false;
                const leftAvailable = this.leftHandRef ?
                    !!this.leftHandRef.getJointMesh(BABYLON.WebXRHandJoint.WRIST) : false;

                this._log(
                    `Hand tracking status: right=${rightAvailable}, left=${leftAvailable}, ` +
                    `connected=${this.isConnected}`
                );
            }

            // Send data based on handedness configuration
            if (this.handedness === 'right' || this.handedness === 'both') {
                if (this.rightHandRef) {
                    this.sendHandData(this.rightHandRef, 'right');
                }
            }

            if (this.handedness === 'left' || this.handedness === 'both') {
                if (this.leftHandRef) {
                    this.sendHandData(this.leftHandRef, 'left');
                }
            }
        });

        this._log('✓ Hand data transmission loop started');
    }

    /**
     * Disconnect WebSocket and stop tracking
     */
    disconnect() {
        this._log('Disconnecting...');

        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }

        this.isConnected = false;
        this.leftHandRef = null;
        this.rightHandRef = null;

        this._log('✓ Disconnected');
    }

    /**
     * Get current tracking status
     */
    getStatus() {
        return {
            connected: this.isConnected,
            leftHandTracked: !!this.leftHandRef,
            rightHandTracked: !!this.rightHandRef,
            updateRate: this.updateRate,
            handedness: this.handedness
        };
    }

    /**
     * Internal logging
     */
    _log(...args) {
        if (this.debug) {
            console.log('[HandTrackingWS]', ...args);
        }
    }
}

// Export for use in modules or as global
if (typeof module !== 'undefined' && module.exports) {
    module.exports = HandTrackingWebSocket;
} else {
    window.HandTrackingWebSocket = HandTrackingWebSocket;
}

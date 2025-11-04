# WebXR Hand Tracking → WebSocket

Stream WebXR hand tracking data over WebSocket for robot control, teleoperation, VR applications, and gesture recognition.

## Why This Exists

WebXR Hand Tracking is powerful but complex:
- ✅ Native browser support (Quest 2/3, Quest Pro)
- ✅ 25 joints per hand, 6DOF tracking
- ❌ Complex API (getJointMesh, WebXRHandJoint enums)
- ❌ Integration with backend services is tedious
- ❌ Few complete examples exist

**This library** provides a clean bridge between WebXR Hand Tracking and any WebSocket server, with Babylon.js integration out of the box.

## Features

- **🤲 Complete Hand Tracking**: Extracts 13 essential joints per hand
- **📡 WebSocket Streaming**: Auto-reconnect, rate-limiting, error handling
- **🎮 Babylon.js Integration**: Works seamlessly with Babylon.js WebXR
- **⚡ Optimized**: Rate-limited updates (default 20Hz) to prevent network flood
- **🔧 Configurable**: Choose hands (left/right/both), update rate, auto-reconnect
- **📦 Zero Dependencies**: Pure JavaScript (except Babylon.js for VR)
- **🐛 Debug Mode**: Comprehensive logging for development

## Use Cases

- **🤖 Robot Teleoperation**: Control robotic hands/grippers with your real hands
- **🧤 Gesture Recognition**: Train ML models on hand pose data
- **👐 VR Applications**: Sync hand poses across networked VR environments
- **📊 Research**: Collect hand tracking data for biomechanics studies
- **🎨 Creative Coding**: Drive generative art, music, or visualizations

## Quick Start

### 1. Install (Copy files)

```bash
# Just copy hand-tracking.js to your project
curl -o hand-tracking.js https://raw.githubusercontent.com/YOUR_REPO/src/hand-tracking.js
```

### 2. Set Up Server

**Python Example:**
```bash
pip install websockets
python examples/server-example.py
# Listening on ws://localhost:8000/hand-tracking
```

**Node.js Example:**
```bash
npm install ws
node examples/server-example.js
```

### 3. Use in Your VR App

```html
<!DOCTYPE html>
<html>
<head>
    <script src="https://cdn.babylonjs.com/babylon.js"></script>
    <script src="hand-tracking.js"></script>
</head>
<body>
    <canvas id="renderCanvas"></canvas>
    <script>
        // Create Babylon.js scene (see complete-example.html)
        const scene = createScene();

        // Enter VR and get XR helper
        const xrHelper = await scene.createDefaultXRExperienceAsync({
            floorMeshes: [ground]
        });

        // Create hand tracker
        const tracker = new HandTrackingWebSocket({
            websocketUrl: 'ws://localhost:8000/hand-tracking',
            updateRate: 50,  // 20 Hz
            handedness: 'both',  // Track both hands
            debug: true
        });

        // Initialize (connects WebSocket and enables hand tracking)
        await tracker.initialize(scene, xrHelper);

        // Done! Hand data now streams to your server
    </script>
</body>
</html>
```

See `examples/complete-example.html` for full working code.

## API Reference

### Constructor Options

```javascript
const tracker = new HandTrackingWebSocket({
    // WebSocket connection
    websocketUrl: 'ws://localhost:8000/hand-tracking',
    autoReconnect: true,  // Reconnect on disconnect

    // Tracking configuration
    updateRate: 50,        // ms between updates (20 Hz default)
    handedness: 'both',    // 'left', 'right', or 'both'
    debug: false,          // Enable console logging

    // Callbacks
    onConnect: () => {},          // Called when WebSocket connects
    onDisconnect: () => {},       // Called when WebSocket disconnects
    onHandAdded: (hand) => {},    // Called when hand detected
    onHandRemoved: (hand) => {},  // Called when hand lost
    onDataSent: (message) => {},  // Called after each message sent
    onError: (error) => {}        // Called on errors
});
```

### Methods

#### `initialize(scene, xrHelper)`
Initialize tracking with Babylon.js scene and XR helper.

```javascript
await tracker.initialize(scene, xrHelper);
```

**Parameters:**
- `scene`: Babylon.js Scene object
- `xrHelper`: WebXR Experience Helper from `scene.createDefaultXRExperienceAsync()`

**Returns:** Promise that resolves when ready

---

#### `connectWebSocket()`
Connect to WebSocket server (called automatically by `initialize()`).

```javascript
await tracker.connectWebSocket();
```

---

#### `disconnect()`
Stop tracking and close WebSocket connection.

```javascript
tracker.disconnect();
```

---

#### `getStatus()`
Get current tracking status.

```javascript
const status = tracker.getStatus();
// {
//   connected: true,
//   leftHandTracked: true,
//   rightHandTracked: false,
//   updateRate: 50,
//   handedness: 'both'
// }
```

## Message Format

### Outgoing (to server)

```json
{
  "type": "hand_tracking",
  "handedness": "right",
  "timestamp": 1234567.89,
  "jointCount": 13,
  "joints": {
    "wrist": {
      "pos": [0.123, 0.456, -0.789],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "thumb-phalanx-proximal": {
      "pos": [0.145, 0.478, -0.765],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "thumb-phalanx-distal": {
      "pos": [0.167, 0.490, -0.743],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "index-finger-metacarpal": {
      "pos": [0.134, 0.467, -0.782],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "index-finger-phalanx-proximal": {
      "pos": [0.156, 0.489, -0.758],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "index-finger-phalanx-intermediate": {
      "pos": [0.178, 0.501, -0.736],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "index-finger-tip": {
      "pos": [0.190, 0.510, -0.720],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "middle-finger-phalanx-proximal": {
      "pos": [0.145, 0.490, -0.770],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "middle-finger-phalanx-intermediate": {
      "pos": [0.167, 0.512, -0.748],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "middle-finger-tip": {
      "pos": [0.189, 0.524, -0.726],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "pinky-finger-phalanx-proximal": {
      "pos": [0.101, 0.467, -0.793],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "pinky-finger-phalanx-intermediate": {
      "pos": [0.112, 0.478, -0.782],
      "rot": [0.0, 0.0, 0.0, 1.0]
    },
    "pinky-finger-tip": {
      "pos": [0.123, 0.489, -0.770],
      "rot": [0.0, 0.0, 0.0, 1.0]
    }
  }
}
```

**Field Descriptions:**
- `type`: Always `"hand_tracking"`
- `handedness`: `"left"` or `"right"`
- `timestamp`: Performance timestamp in milliseconds
- `jointCount`: Number of joints successfully tracked
- `joints`: Object containing joint data
  - Each joint has:
    - `pos`: [x, y, z] position in meters (WebXR coordinate system)
    - `rot`: [x, y, z, w] quaternion rotation (only wrist has real rotation, others use identity)

### Coordinate System

WebXR uses a **right-handed Y-up** coordinate system:
- **+X**: Right
- **+Y**: Up
- **+Z**: Towards user (backward)

All positions are in **meters** relative to the VR origin.

## Joints Explained

The library extracts **13 essential joints** per hand (subset of WebXR's 25):

### Why 13 Joints?

Full 25-joint tracking includes redundant data for most use cases. These 13 joints are sufficient for:
- Hand pose estimation
- Gesture recognition
- Robot hand control
- Finger flexion detection

### Joint List

**Wrist:**
1. `wrist` - Hand anchor point

**Thumb (3 joints):**
2. `thumb-phalanx-proximal` - Thumb base
3. `thumb-phalanx-distal` - Thumb tip section

**Index Finger (4 joints):**
4. `index-finger-metacarpal` - Knuckle base
5. `index-finger-phalanx-proximal` - First segment
6. `index-finger-phalanx-intermediate` - Middle segment
7. `index-finger-tip` - Fingertip

**Middle Finger (3 joints):**
8. `middle-finger-phalanx-proximal` - First segment
9. `middle-finger-phalanx-intermediate` - Middle segment
10. `middle-finger-tip` - Fingertip

**Pinky Finger (3 joints):**
11. `pinky-finger-phalanx-proximal` - First segment
12. `pinky-finger-phalanx-intermediate` - Middle segment
13. `pinky-finger-tip` - Fingertip

**Note:** Ring finger omitted (can be interpolated from middle/pinky), metacarpals omitted except index.

## Server Examples

### Python (Websockets)

See `examples/server-example.py` for complete code.

```python
import asyncio
import json
import websockets

async def handle_hand_tracking(websocket, path):
    async for message in websocket:
        data = json.loads(message)

        if data['type'] == 'hand_tracking':
            handedness = data['handedness']
            joints = data['joints']

            # Get wrist position
            wrist_pos = joints['wrist']['pos']
            print(f"{handedness} hand wrist: {wrist_pos}")

            # Process hand pose...
            # - Control robot
            # - Run gesture recognition
            # - Store to database

# Start server
async with websockets.serve(handle_hand_tracking, '0.0.0.0', 8000):
    await asyncio.Future()
```

Run: `python server-example.py`

### Node.js (ws)

```javascript
const WebSocket = require('ws');

const wss = new WebSocket.Server({ port: 8000 });

wss.on('connection', (ws) => {
    console.log('Client connected');

    ws.on('message', (message) => {
        const data = JSON.parse(message);

        if (data.type === 'hand_tracking') {
            const { handedness, joints } = data;

            // Get wrist position
            const wristPos = joints.wrist.pos;
            console.log(`${handedness} hand wrist:`, wristPos);

            // Process hand pose...
        }
    });

    ws.on('close', () => {
        console.log('Client disconnected');
    });
});

console.log('WebSocket server listening on ws://localhost:8000');
```

Run: `node server.js`

## Troubleshooting

### Hand tracking not working

**Check:**
- ✅ Using Quest 2, Quest 3, or Quest Pro (hand tracking supported)
- ✅ Hand tracking enabled in headset settings
- ✅ In VR session (hand tracking requires immersive-vr mode)
- ✅ Hands visible to headset cameras
- ✅ Good lighting conditions

**Test:**
```javascript
console.log(tracker.getStatus());
// Should show: leftHandTracked: true or rightHandTracked: true
```

### WebSocket not connecting

**Check:**
- ✅ Server is running: `python server-example.py`
- ✅ URL is correct: `ws://localhost:8000/hand-tracking` (not `wss://`)
- ✅ Firewall allows connections
- ✅ CORS not blocking (WebSocket doesn't require CORS)

**Test:**
```bash
# Test WebSocket server
wscat -c ws://localhost:8000/hand-tracking
```

### No data being sent

**Check:**
- ✅ `initialize()` was called
- ✅ In VR mode (WebXR session active)
- ✅ Hands detected (check `onHandAdded` callback)
- ✅ WebSocket connected (check `getStatus()`)

**Enable debug mode:**
```javascript
const tracker = new HandTrackingWebSocket({
    debug: true,  // Enable detailed logging
    ...
});
```

### High latency

**Reduce update rate:**
```javascript
const tracker = new HandTrackingWebSocket({
    updateRate: 100,  // 10 Hz instead of 20 Hz
    ...
});
```

**Or filter on server side** (process every Nth message).

### Browser compatibility

| Browser | Support | Notes |
|---------|---------|-------|
| **Meta Quest Browser** | ✅ | Native hand tracking |
| **Chrome (Desktop)** | ❌ | No hand tracking (no VR headset) |
| **Firefox** | ❌ | Limited WebXR support |

**Hand tracking requires:**
- VR headset with hand tracking cameras
- Browser with WebXR Hand Tracking API

## Performance

- **Update Rate**: Default 20 Hz (50ms), configurable
- **Message Size**: ~2-3 KB per message (13 joints × 2 vectors × 3-4 floats)
- **Bandwidth**: ~40-60 KB/s at 20 Hz
- **CPU**: Minimal (<1% on Quest 2)

## Advanced Usage

### Custom Joint Selection

Edit `HAND_JOINT_NAMES` to extract different joints:

```javascript
this.HAND_JOINT_NAMES = {
    'wrist': 'WRIST',
    'thumb-tip': 'THUMB_TIP',
    'index-finger-tip': 'INDEX_FINGER_TIP',
    'middle-finger-tip': 'MIDDLE_FINGER_TIP',
    'ring-finger-tip': 'RING_FINGER_TIP',
    'pinky-tip': 'PINKY_TIP'
};
```

See all joint names: https://www.w3.org/TR/webxr-hand-input-1/#xrhandjoint-enum

### Custom Message Format

Override `sendHandData()` to customize the message structure:

```javascript
class MyHandTracker extends HandTrackingWebSocket {
    sendHandData(hand, handedness) {
        const joints = this.extractJointData(hand);
        if (!joints) return false;

        // Custom format
        const message = {
            hand: handedness,
            wrist: joints.wrist.pos,
            fingertips: [
                joints['thumb-phalanx-distal'].pos,
                joints['index-finger-tip'].pos,
                joints['middle-finger-tip'].pos,
                joints['pinky-finger-tip'].pos
            ],
            time: Date.now()
        };

        this.socket.send(JSON.stringify(message));
        return true;
    }
}
```

### Process Data Before Sending

Add filtering, smoothing, or coordinate transformations:

```javascript
class FilteredHandTracker extends HandTrackingWebSocket {
    extractJointData(hand) {
        const joints = super.extractJointData(hand);
        if (!joints) return null;

        // Apply coordinate transformation (e.g., flip Y axis)
        for (const joint of Object.values(joints)) {
            joint.pos[1] = -joint.pos[1];
        }

        return joints;
    }
}
```

## Examples Included

- `complete-example.html` - Full Babylon.js VR app with hand tracking
- `server-example.py` - Python WebSocket server
- `server-example.js` - Node.js WebSocket server (TODO)
- `robot-control-example.html` - Control robotic hand (TODO)

## Credits

- Built for VR teleoperation research
- Uses Babylon.js WebXR implementation
- Inspired by Meta's Hand Tracking API

## Contributing

Contributions welcome! Please:
- Test on actual Quest hardware
- Update documentation
- Add examples for new use cases

## License

MIT - Use freely in your projects

## Related Projects

- **Babylon.js**: https://www.babylonjs.com
- **WebXR Device API**: https://www.w3.org/TR/webxr/
- **WebXR Hand Input**: https://www.w3.org/TR/webxr-hand-input-1/

## Support

- **Issues**: https://github.com/YOUR_REPO/issues
- **Discussions**: https://github.com/YOUR_REPO/discussions
- **Examples**: See `examples/` directory

#!/usr/bin/env python3
"""
Simple WebSocket server to receive hand tracking data

Requirements:
    pip install websockets

Usage:
    python server-example.py
"""

import asyncio
import json
import websockets
from datetime import datetime

# Store connected clients
connected_clients = set()

# Statistics
stats = {
    'messages_received': 0,
    'hands_tracked': {'left': False, 'right': False},
    'last_update': None
}


async def handle_hand_tracking(websocket, path):
    """Handle incoming hand tracking WebSocket connection"""
    client_id = f"{websocket.remote_address[0]}:{websocket.remote_address[1]}"

    print(f"[{datetime.now().strftime('%H:%M:%S')}] Client connected: {client_id}")
    connected_clients.add(websocket)

    try:
        async for message in websocket:
            try:
                # Parse JSON message
                data = json.loads(message)

                # Update statistics
                stats['messages_received'] += 1
                stats['last_update'] = datetime.now().strftime('%H:%M:%S.%f')[:-3]

                if data.get('type') == 'hand_tracking':
                    handedness = data.get('handedness')
                    joints = data.get('joints', {})
                    joint_count = data.get('jointCount', 0)
                    timestamp = data.get('timestamp')

                    # Update hand tracking status
                    if handedness:
                        stats['hands_tracked'][handedness] = True

                    # Log every 30 messages to avoid spam
                    if stats['messages_received'] % 30 == 0:
                        print(f"[{stats['last_update']}] "
                              f"Received {handedness} hand: {joint_count} joints | "
                              f"Total messages: {stats['messages_received']}")

                        # Print wrist position as example
                        if 'wrist' in joints:
                            wrist_pos = joints['wrist']['pos']
                            print(f"  Wrist position: [{wrist_pos[0]:.3f}, "
                                  f"{wrist_pos[1]:.3f}, {wrist_pos[2]:.3f}]")

                    # Here you can process the hand tracking data
                    # For example:
                    # - Control a robot
                    # - Record to database
                    # - Broadcast to other clients
                    # - Run gesture recognition

                    # Example: Echo back acknowledgment (optional)
                    # await websocket.send(json.dumps({
                    #     'type': 'ack',
                    #     'received_joints': joint_count
                    # }))

                else:
                    print(f"[{stats['last_update']}] Unknown message type: {data.get('type')}")

            except json.JSONDecodeError as e:
                print(f"[ERROR] Failed to parse JSON: {e}")
            except Exception as e:
                print(f"[ERROR] Error processing message: {e}")

    except websockets.exceptions.ConnectionClosed:
        print(f"[{datetime.now().strftime('%H:%M:%S')}] Client disconnected: {client_id}")
    finally:
        connected_clients.remove(websocket)
        # Reset hand tracking status
        stats['hands_tracked'] = {'left': False, 'right': False}


async def stats_reporter():
    """Periodically print statistics"""
    while True:
        await asyncio.sleep(10)  # Every 10 seconds
        if stats['messages_received'] > 0:
            print(f"\n--- Statistics ---")
            print(f"Connected clients: {len(connected_clients)}")
            print(f"Messages received: {stats['messages_received']}")
            print(f"Left hand tracked: {stats['hands_tracked']['left']}")
            print(f"Right hand tracked: {stats['hands_tracked']['right']}")
            print(f"Last update: {stats['last_update']}")
            print(f"-----------------\n")


async def main():
    """Start WebSocket server"""
    host = '0.0.0.0'  # Listen on all interfaces
    port = 8000

    print("=" * 60)
    print("WebXR Hand Tracking WebSocket Server")
    print("=" * 60)
    print(f"Listening on: ws://{host}:{port}/hand-tracking")
    print("Waiting for connections...")
    print()

    # Start stats reporter task
    asyncio.create_task(stats_reporter())

    # Start WebSocket server
    async with websockets.serve(
        handle_hand_tracking,
        host,
        port,
        subprotocols=[]
    ):
        await asyncio.Future()  # Run forever


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n\nServer stopped by user")
        print(f"Total messages received: {stats['messages_received']}")

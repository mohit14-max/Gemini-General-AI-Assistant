"""MQTT integration placeholder for the future ESP32 connection.

Planned responsibilities:
- Subscribe to telemetry topics such as iot/devices/{device_id}/telemetry
- Publish validated commands to iot/devices/{device_id}/commands
- Verify device acknowledgements before reporting an action as successful

Do not expose broker credentials or connect browser clients directly to a private broker.
"""

class IoTMqttService:
    def __init__(self):
        self.connected = False

    async def connect(self):
        raise NotImplementedError("Configure a broker and implement authenticated MQTT connection first.")

    async def publish_device_command(self, device_id: str, command: dict):
        raise NotImplementedError("Add server-side device authorization and command validation first.")

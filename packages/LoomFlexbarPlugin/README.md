
# LoomFlexbarPlugin

A Flexbar plugin connect to loom.

## Installation


### **Prerequisites**

- Node.js 18 or later  
- FlexDesigner v1.0.0 or later  
- A Flexbar device 
- Install FlexCLI  
  ```
  npm install -g @eniac/flexcli
  ```

### Clone & Setup

```
git clone .git
cd LoomFlexbarPlugin
npm install
```

## Debug

```
npm run dev
```

## Build & Pack

```
npm run build
npm run plugin:pack --path com.eniac.example.plugin
```

## WebSocket Server

The plugin includes a local WebSocket server to communicate with the Loom browser extension.

- **Port**: 7788
- **Protocol**: `ws://localhost:7788`

### Message Protocol

Messages are JSON objects with a `type` and `data` field.

#### Loom -> Flexbar

**Update Suggestions**
```json
{
  "type": "suggestions_update",
  "data": {
    "suggestions": [
      { "id": "1", "label": "Suggestion 1" },
      { "id": "2", "label": "Suggestion 2" }
    ]
  }
}
```

**Update Connection Status**
```json
{
  "type": "status_update",
  "data": {
    "status": "connected"
  }
}
```

#### Flexbar -> Loom

**Suggestion Clicked**
```json
{
  "type": "suggestion_clicked",
  "data": {
    "id": "1",
    "key": "com.bbfat.loomflexbarplugin.suggestion"
  }
}
```

## Troubleshooting

**Port 7788 in use**
If the WebSocket server fails to start, check if port 7788 is already in use by another application.
The plugin logs errors to the Flexbar console.

**Connection Issues**
Ensure the Loom browser extension is running and attempting to connect to `ws://localhost:7788`.
Check the connection status indicator on the Flexbar device.

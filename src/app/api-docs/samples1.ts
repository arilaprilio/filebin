export const CREATE_REQUEST = `curl -X POST {{BASE}}/api/bins \\
  -H "Content-Type: application/json" \\
  -d '{ "name": "myfiles2024", "key": "rahasia123" }'`;

export const CREATE_AUTO = `curl -X POST {{BASE}}/api/bins`;

export const CREATE_RESPONSE = `{
  "id": "myfiles2024",
  "ownerKey": "rahasia123",
  "files": [],
  "createdAt": "2025-10-24T07:00:00.000Z",
  "updatedAt": "2025-10-24T07:00:00.000Z",
  "expiresAt": "2025-10-31T07:00:00.000Z",
  "totalSize": 0,
  "fileCount": 0,
  "approved": true,
  "readonly": false
}`;

export const GET_REQUEST = `curl {{BASE}}/api/bins/{{BIN}}`;

export const GET_OWNER = `curl {{BASE}}/api/bins/{{BIN}} \\
  -H "X-Owner-Key: {{KEY}}"`;

export const GET_RESPONSE = `{
  "id": "{{BIN}}",
  "isOwner": true,
  "files": [
    {
      "id": "a1b2c3d4e5f6",
      "name": "photo.jpg",
      "size": 102400,
      "type": "image/jpeg",
      "uploadedAt": "2025-10-24T07:05:00.000Z",
      "expiresAt": "2025-10-31T07:05:00.000Z",
      "downloads": 0
    }
  ],
  "createdAt": "2025-10-24T07:00:00.000Z",
  "expiresAt": "2025-10-31T07:00:00.000Z",
  "totalSize": 102400,
  "fileCount": 1
}`;

export const UPLOAD_STEP1 = `curl -X POST {{BASE}}/api/bins/{{BIN}}/files \\
  -H "Content-Type: application/json" \\
  -H "X-Owner-Key: {{KEY}}" \\
  -d '{ "fileName": "photo.jpg", "fileSize": 102400, "fileType": "image/jpeg" }'`;

export const UPLOAD_STEP1_RESPONSE = `{
  "uploadUrl": "https://gateway.storjshare.io/{{BUCKET}}/bins/{{BIN}}/a1b2c3d4e5f6-photo.jpg?X-Amz-Signature=...",
  "file": {
    "id": "a1b2c3d4e5f6",
    "name": "photo.jpg",
    "size": 102400,
    "type": "image/jpeg",
    "storjKey": "bins/{{BIN}}/a1b2c3d4e5f6-photo.jpg",
    "uploadedAt": "2025-10-24T07:05:00.000Z",
    "expiresAt": "2025-10-31T07:05:00.000Z",
    "downloads": 0
  }
}`;

export const UPLOAD_STEP2 = `curl -X PUT "{{URL}}" \\
  -H "Content-Type: image/jpeg" \\
  --upload-file photo.jpg`;

export const UPLOAD_STEP2_JS = `const res = await fetch(uploadUrl, {
  method: "PUT",
  headers: { "Content-Type": file.type },
  body: file
});`;

export const DOWNLOAD_WGET = `wget {{BASE}}/b/{{BIN}}/photo.jpg`;

export const DOWNLOAD_CURL = `curl -L -o photo.jpg {{BASE}}/b/{{BIN}}/photo.jpg`;

export const ZIP_REQUEST = `curl {{BASE}}/api/bins/{{BIN}}/zip`;

export const ZIP_RESPONSE = `{
  "binId": "{{BIN}}",
  "files": [
    { "name": "photo.jpg", "size": 102400, "url": "https://gateway.storjshare.io/...?X-Amz-Signature=..." },
    { "name": "doc.pdf",   "size": 55210,  "url": "https://gateway.storjshare.io/...?X-Amz-Signature=..." }
  ]
}`;

export const DEL_FILE = `curl -X DELETE {{BASE}}/api/bins/{{BIN}}/files/{{FILEID}} \\
  -H "X-Owner-Key: {{KEY}}"`;

export const DEL_FILE_RESPONSE = `{ "success": true }`;

export const DEL_BIN = `curl -X DELETE {{BASE}}/api/bins/{{BIN}} \\
  -H "X-Owner-Key: {{KEY}}"`;

export const DEL_BIN_RESPONSE = `{ "success": true, "deleted": "{{BIN}}" }`;

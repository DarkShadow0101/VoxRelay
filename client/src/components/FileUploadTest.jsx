// client/src/components/FileUploadTest.jsx
import { useState } from "react";
import { uploadFile } from "../utils/storageService";

export default function FileUploadTest() {
  const [file, setFile] = useState(null);
  const [url, setUrl] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  async function handleUpload() {
    if (!file) {
      setStatusMsg("Pick a file first!");
      return;
    }
    try {
      setStatusMsg("Uploading...");
      const downloadUrl = await uploadFile(file);
      setUrl(downloadUrl);
      setStatusMsg("Uploaded!");
    } catch (err) {
      console.error(err);
      setStatusMsg("Upload failed: " + err.message);
    }
  }

  return (
    <div style={{ padding: 20 }}>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <button onClick={handleUpload} style={{ marginLeft: 8 }}>Upload</button>
      {statusMsg && <p>{statusMsg}</p>}
      {url && (
        <p>
          Uploaded: <a href={url} target="_blank" rel="noreferrer">Open</a>
        </p>
      )}
    </div>
  );
}

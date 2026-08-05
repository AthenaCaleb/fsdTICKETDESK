import { useRef, useState } from 'react';
import * as ticketService from '../services/ticketService';

export default function AttachmentUploader({ ticketId, attachments, onUploaded }) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  async function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    setError(null);
    setProgress(0);

    try {
      const attachment = await ticketService.uploadAttachment(ticketId, file, (evt) => {
        setProgress(Math.round((evt.loaded * 100) / evt.total));
      });
      onUploaded(attachment);
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  return (
    <div className="attachment-uploader">
      <h4>Attachments</h4>
      <ul className="attachment-list">
        {attachments.map((a) => (
          <li key={a._id}>
            <a href={ticketService.attachmentDownloadUrl(ticketId, a._id)} target="_blank" rel="noreferrer">
              {a.filename}
            </a>
            <span className="attachment-meta">{Math.round(a.size / 1024)} KB</span>
          </li>
        ))}
        {attachments.length === 0 && <li className="attachment-empty">No attachments yet</li>}
      </ul>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp,application/pdf"
        onChange={handleFileChange}
        disabled={uploading}
      />
      {uploading && <p>Uploading... {progress}%</p>}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}

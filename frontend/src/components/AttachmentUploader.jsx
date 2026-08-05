import { useRef, useState } from 'react';
import * as ticketService from '../services/ticketService';

export default function AttachmentUploader({ ticketId, attachments, onUploaded }) {
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);

  // TODO(STUDENT): Implement the file-select + upload-progress flow.
  // Build:
  //   1. Read the selected file off `e.target.files[0]` (bail out if none
  //      was selected - a user can cancel the file picker).
  //   2. Set `uploading` true, clear any previous `error`, reset
  //      `progress` to 0.
  //   3. Call `ticketService.uploadAttachment(ticketId, file, onProgress)`
  //      - the third argument is a callback Axios invokes with
  //      `{ loaded, total }` as bytes stream up; convert that into a 0-100
  //      percentage and feed it into `setProgress(...)`.
  //   4. On success, call `onUploaded(attachment)` (the prop this
  //      component receives) so the parent page can add it to the visible
  //      list.
  //   5. On failure, store a readable message into `error`.
  //   6. Either way, set `uploading` false and reset the file input's
  //      value (so selecting the *same* file again still fires onChange).
  // Pattern to follow: this is the exact same "set loading, try the async
  // call, catch, finally reset loading" shape used throughout this app -
  // components/CreateTicketModal.jsx's handleSubmit is a clean example to
  // copy the shape from.
  // Test it: choosing an image or PDF should show a live progress
  // percentage, then the file should appear in the attachment list above.
  // Right now choosing a file does nothing at all.
  async function handleFileChange(e) {}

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

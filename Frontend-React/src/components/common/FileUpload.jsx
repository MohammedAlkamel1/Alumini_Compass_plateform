import { useState, useRef, useCallback } from 'react';
import { Upload, File, X } from 'lucide-react';

export default function FileUpload({
  onFileSelect,
  accept,
  maxSize,
  label = 'Upload file',
  error: externalError,
}) {
  const [dragOver, setDragOver] = useState(false);
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const inputRef = useRef(null);

  const validate = useCallback(
    (selectedFile) => {
      if (!selectedFile) return false;

      if (accept) {
        const allowed = accept.split(',').map((t) => t.trim());
        const ext = '.' + selectedFile.name.split('.').pop().toLowerCase();
        const matchesExt = allowed.some((a) => a.toLowerCase() === ext);
        const matchesMime = allowed.some((a) => selectedFile.type.match(a));
        if (!matchesExt && !matchesMime) {
          setError(`File type not accepted. Accepted: ${accept}`);
          return false;
        }
      }

      if (maxSize && selectedFile.size > maxSize) {
        const mb = maxSize / (1024 * 1024);
        setError(`File must be smaller than ${mb}MB`);
        return false;
      }

      return true;
    },
    [accept, maxSize],
  );

  const handleSelect = useCallback(
    (selectedFile) => {
      setError('');
      if (validate(selectedFile)) {
        setFile(selectedFile);
        onFileSelect?.(selectedFile);
      } else {
        setFile(null);
        onFileSelect?.(null);
      }
    },
    [validate, onFileSelect],
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragOver(false);
      const dropped = e.dataTransfer.files?.[0];
      if (dropped) handleSelect(dropped);
    },
    [handleSelect],
  );

  const handleChange = useCallback(
    (e) => {
      const selected = e.target.files?.[0];
      if (selected) handleSelect(selected);
    },
    [handleSelect],
  );

  const handleRemove = useCallback(() => {
    setFile(null);
    setError('');
    onFileSelect?.(null);
    if (inputRef.current) inputRef.current.value = '';
  }, [onFileSelect]);

  const displayError = externalError || error;

  const formatSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="w-full">
      {label && (
        <p className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          {label}
        </p>
      )}
      {file ? (
        <div className="flex items-center justify-between p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50">
          <div className="flex items-center gap-3 min-w-0">
            <File className="w-5 h-5 text-blue-500 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate">
                {file.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {formatSize(file.size)}
              </p>
            </div>
          </div>
          <button
            onClick={handleRemove}
            className="text-gray-400 hover:text-red-500 transition-colors p-1 shrink-0"
            aria-label="Remove file"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          className={`
            flex flex-col items-center justify-center gap-2 p-6 rounded-lg border-2 border-dashed
            cursor-pointer transition-colors duration-200
            ${
              dragOver
                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 bg-gray-50 dark:bg-gray-800/30'
            }
          `.trim()}
        >
          <Upload className="w-8 h-8 text-gray-400 dark:text-gray-500" />
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Drag & drop or <span className="text-blue-600 dark:text-blue-400 font-medium">browse</span>
          </p>
          {accept && (
            <p className="text-xs text-gray-400 dark:text-gray-500">Accepted: {accept}</p>
          )}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
      />
      {displayError && (
        <p className="mt-1 text-sm text-red-500 dark:text-red-400">{displayError}</p>
      )}
    </div>
  );
}

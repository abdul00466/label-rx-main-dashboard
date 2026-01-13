
import React, { useState, useRef } from 'react';

interface FileUploadProps {
  onFileSelect: (file: File | null) => void;
  acceptedTypes?: string[];
  maxSize?: number;
}

export const FileUpload: React.FC<FileUploadProps> = ({ 
  onFileSelect, 
  acceptedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'],
  maxSize = 10 * 1024 * 1024 // 10MB
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validationError, setValidationError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelection(files[0]);
    }
  };

  const handleFileSelection = (file: File) => {
    setValidationError('');
    
    // Check file type
    if (!acceptedTypes.includes(file.type)) {
      const error = `Invalid file type. Please select a JPG, PNG, or PDF file. Selected: ${file.type}`;
      setValidationError(error);
      return;
    }
    
    // Check file size
    if (file.size > maxSize) {
      const error = `File too large. Maximum size is ${Math.round(maxSize / (1024 * 1024))}MB. Selected file: ${Math.round(file.size / (1024 * 1024))}MB`;
      setValidationError(error);
      return;
    }
    
    setSelectedFile(file);
    onFileSelect(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileSelection(files[0]);
    }
  };

  const handleChooseFile = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full mt-[5px] max-md:max-w-full">
      <div 
        className={`border border-primary flex flex-col items-center justify-center bg-primary/5 px-20 py-7 rounded-md border-dashed max-md:max-w-full max-md:px-5 transition-colors ${
          isDragOver ? 'bg-primary/10 border-primary' : ''
        } ${selectedFile ? 'border-green-500 bg-green-50 dark:bg-green-950' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
        aria-label="File upload area"
      >
        <div className="flex w-[298px] max-w-full flex-col items-center">
          <img
            src="https://cdn.builder.io/api/v1/image/assets/6e4c4e2d7a974b43957910d8d2bf3aa4/46227c0ddedfdfc7479ba62d6b854798e1f36d26?placeholderIfAbsent=true"
            className="aspect-[1] object-contain w-[42px]"
            alt="Upload icon"
          />
          <div className="flex w-full max-w-[298px] flex-col items-stretch">
            <div className="text-muted-foreground font-light">
              <div className="text-center">
                {selectedFile ? (
                  <span className="text-green-600 dark:text-green-400 font-medium">{selectedFile.name}</span>
                ) : (
                  'Drag and drop your file in here'
                )}
              </div>
              <div className="text-center">
                File Supported : JPG, PNG, PDF. Maximum Size 10mb
              </div>
            </div>
            {validationError && (
              <div className="text-red-500 dark:text-red-400 text-sm text-center mt-2">
                {validationError}
              </div>
            )}
            <div className="self-center flex items-center gap-[5px] text-center mt-2">
              <div className="text-muted-foreground font-light self-stretch my-auto">
                Or
              </div>
              <button
                type="button"
                onClick={handleChooseFile}
                className="text-primary self-stretch font-medium capitalize my-auto py-0.5 hover:underline focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
              >
                Choose file
              </button>
            </div>
          </div>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileInputChange}
        accept={acceptedTypes.join(',')}
        className="hidden"
        aria-label="File input"
      />
    </div>
  );
};

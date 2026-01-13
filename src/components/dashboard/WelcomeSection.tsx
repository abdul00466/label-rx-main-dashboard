
import React, { useState } from 'react';
import { UploadForm } from '@/components/upload-form';
import { Product } from '@/types/product';

interface ProductFormData {
  productName: string;
  industry: string;
  labelImage: File | null;
}

interface WelcomeSectionProps {
  onUploadClick?: () => void;
  onProductSubmitted?: (productData: ProductFormData) => Promise<{ productId: string; product: Product }> | void;
}

export const WelcomeSection: React.FC<WelcomeSectionProps> = ({ 
  onUploadClick, 
  onProductSubmitted 
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(false);

  const handleUploadClick = () => {
    setShowUploadForm(true);
    onUploadClick?.();
  };

  const handleCloseForm = () => {
    setShowUploadForm(false);
  };

  const handleFormSubmit = (data: ProductFormData) => {
    onProductSubmitted?.(data);
    setShowUploadForm(false);
  };

  return (
    <>
      <main className="flex w-full h-full flex-col justify-center items-center px-4 py-8">
        <div className="flex w-[777px] max-w-full flex-col justify-center items-center gap-11 max-md:w-[90%] max-md:max-w-[600px] max-sm:w-[90%]">
          <section className="flex h-[118px] flex-col justify-center items-center gap-[18px] self-stretch">
            <div className="flex flex-col items-center justify-center gap-2.5 flex-[1_0_0] self-stretch">
              <h1 className="flex-[1_0_0] self-stretch text-foreground text-center text-[34px] font-medium tracking-[-1.36px] max-md:text-[28px] max-sm:text-2xl max-sm:tracking-[-1px]">
                Welcome to LabelRX
              </h1>
              <p className="self-stretch text-muted-foreground text-center text-sm font-light leading-[25.9px] max-md:text-[13px] max-sm:text-xs max-sm:leading-[20.4px]">
                Ready to check your labels for FDA compliance? Upload your product
                label to start your compliance check — your report will be ready
                within 48 hours
              </p>
            </div>
          </section>
          <button
            onClick={handleUploadClick}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className="text-primary-foreground text-center text-sm font-medium capitalize w-[185px] gap-2.5 cursor-pointer transition-all duration-200 ease-in-out px-[25px] py-5 rounded-[5px] max-sm:text-[13px] max-sm:w-full max-sm:max-w-[200px] max-sm:px-5 max-sm:py-[18px] focus:outline-none focus:ring-2 focus:ring-primary focus:ring-opacity-50 focus:ring-offset-2 bg-primary hover:bg-primary/90 transform hover:scale-105 shadow-md hover:shadow-lg"
            aria-label="Upload your product label for FDA compliance check"
            type="button"
          >
            Upload Label
          </button>
        </div>
      </main>

      {showUploadForm && (
        <div className="fixed inset-0 z-50">
          <UploadForm 
            onClose={handleCloseForm}
            onSubmit={handleFormSubmit}
          />
        </div>
      )}
    </>
  );
};

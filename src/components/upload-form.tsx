import React, { useState, useEffect } from 'react';
import { StepIndicator } from './ui/step-indicator';
import { FormField } from './ui/form-field';
import { FileUpload } from './ui/file-upload';
import { SubscriptionPlanSelector } from './subscription/SubscriptionPlanSelector';
import { Product } from '@/types/product';
import { PlanOption, AddOnOption } from '@/types/subscription';
import { useTheme } from '@/contexts/ThemeContext';

interface FormData {
  productName: string;
  industry: string;
  labelImage: File | null;
}

interface UploadFormProps {
  onClose?: () => void;
  onSubmit?: (data: FormData) => Promise<{ productId: string; product: Product }> | void;
  editingProduct?: Product | null;
}

export const UploadForm: React.FC<UploadFormProps> = ({ onClose, onSubmit, editingProduct }) => {
  const { isDarkMode } = useTheme();
  const [currentStep, setCurrentStep] = useState<'upload' | 'subscription'>('upload');
  const [formData, setFormData] = useState<FormData>({
    productName: '',
    industry: '',
    labelImage: null
  });

  // Pre-populate form when editing
  useEffect(() => {
    if (editingProduct) {
      setFormData({
        productName: editingProduct.productName,
        industry: editingProduct.industry,
        labelImage: null // We don't pre-populate the image since it's already uploaded
      });
    }
  }, [editingProduct]);

  const [isIndustryDropdownOpen, setIsIndustryDropdownOpen] = useState(false);

  const industries = [
    'Technology',
    'Healthcare',
    'Finance',
    'Manufacturing',
    'Retail',
    'Education',
    'Food & Beverage',
    'Automotive',
    'Real Estate',
    'Entertainment'
  ];

  const handleProductNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setFormData(prev => ({
      ...prev,
      productName: newValue
    }));
  };

  const handleIndustrySelect = (industry: string) => {
    setFormData(prev => ({
      ...prev,
      industry
    }));
    setIsIndustryDropdownOpen(false);
  };

  const handleFileSelect = (file: File | null) => {
    setFormData(prev => ({
      ...prev,
      labelImage: file
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isFormValid) {
      return;
    }
    
    // If editing an existing product, update directly without payment
    if (editingProduct) {
      onSubmit?.(formData);
      onClose?.();
      return;
    }
    
    // For new products, go to subscription/payment step
    setCurrentStep('subscription');
  };

  const handleBackToUpload = () => {
    setCurrentStep('upload');
  };

  const handleSubscriptionSubmit = async (subscriptionData: { plan: PlanOption; addOns: AddOnOption[]; formData?: FormData & { productId?: string } }) => {
    try {
      const result = await onSubmit?.(formData);
      
      // Pass the product ID to the subscription component if available
      if (result && 'productId' in result) {
        subscriptionData.formData = { ...formData, productId: result.productId };
      }
      
      return result;
    } catch (error) {
      console.error('Error creating product in subscription flow:', error);
      throw error;
    }
  };

  const handleClose = () => {
    onClose?.();
  };

  const isFormValid = formData.productName.trim() !== '' && 
                     formData.industry !== '' && 
                     (editingProduct ? true : formData.labelImage !== null); // Image is optional when editing

  if (currentStep === 'subscription') {
    return (
      <SubscriptionPlanSelector
        onBack={handleBackToUpload}
        onSubmit={handleSubscriptionSubmit}
        formData={formData}
      />
    );
  }

  return (
    <div className={`fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 ${isDarkMode ? 'dark' : ''}`}>
      <div className="max-w-[624px] w-full bg-card text-card-foreground rounded-lg border border-border shadow-sm max-h-[90vh] flex flex-col relative">
        {onClose && (
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 text-muted-foreground hover:text-foreground text-xl font-bold z-10"
            aria-label="Close form"
          >
            ×
          </button>
        )}
        
        <header className="w-full p-10 pb-5 border-b border-border">
          <StepIndicator currentStep={1} totalSteps={2} />
          <div className="w-full text-foreground mt-5">
            <h1 className="text-[34px] font-medium tracking-[-1.36px]">
              {editingProduct ? 'Edit product details' : 'Upload a label'}
            </h1>
            <p className="text-sm font-light leading-[26px] mt-2.5">
              {editingProduct ? 'Update the product details below' : 'Fill in the detail below before uploading your report'}
            </p>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-10 py-5">
          <form 
            onSubmit={handleSubmit}
            className="flex w-full flex-col items-stretch justify-center"
          >
            
            <FormField label="Product Name">
                <input
                type="text"
                value={formData.productName}
                onChange={handleProductNameChange}
                placeholder="Type In |"
                className="text-foreground self-stretch rounded border border-primary min-h-[50px] w-full gap-2.5 bg-background px-[15px] py-3 border-solid focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                required
                aria-label="Product name"
              />
            </FormField>

            <FormField label="Industry" className="mt-5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsIndustryDropdownOpen(!isIndustryDropdownOpen)}
                  className="justify-between items-center rounded border border-border flex min-h-[50px] w-full gap-[40px_100px] flex-wrap bg-background px-[15px] py-3 border-solid focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
                  aria-expanded={isIndustryDropdownOpen}
                  aria-haspopup="listbox"
                  aria-label="Select industry"
                >
                  <span className="text-foreground self-stretch my-auto">
                    {formData.industry || 'Type In |'}
                  </span>
                  <img
                    src="https://cdn.builder.io/api/v1/image/assets/6e4c4e2d7a974b43957910d8d2bf3aa4/d07205fec5035f846c44a9f574d669e9046221da?placeholderIfAbsent=true"
                    className="aspect-[1] object-contain w-6 self-stretch shrink-0 my-auto"
                    alt="Dropdown arrow"
                  />
                </button>
                
                {isIndustryDropdownOpen && (
                  <div 
                    className="absolute top-full left-0 right-0 bg-popover border border-border rounded-md shadow-lg z-10 mt-1 max-h-60 overflow-y-auto"
                    role="listbox"
                    aria-label="Industry options"
                  >
                    {industries.map((industry) => (
                        <button
                        key={industry}
                        type="button"
                        onClick={() => handleIndustrySelect(industry)}
                        className="w-full text-left px-[15px] py-3 hover:bg-accent focus:bg-accent focus:outline-none text-popover-foreground border-b border-border last:border-b-0"
                        role="option"
                        aria-selected={formData.industry === industry}
                      >
                        {industry}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </FormField>

            <FormField label={editingProduct ? "Upload New Label Image (Optional)" : "Upload Label Image"} className="mt-5">
              <FileUpload onFileSelect={handleFileSelect} />
            </FormField>

            <div className="mt-4 p-3 bg-muted rounded text-xs text-muted-foreground">
              <div>Product Name: {formData.productName || 'empty'}</div>
              <div>Industry: {formData.industry || 'empty'}</div>
              <div>File: {formData.labelImage ? formData.labelImage.name : 'none'}</div>
              <div>Form Valid: {isFormValid ? 'Yes' : 'No'}</div>
            </div>

            <div className="mt-8">
              
            </div>
          </form>
        </div>

        <div className="p-10 pt-5 border-t border-border">
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={!isFormValid}
            className={`w-full gap-2.5 px-[25px] py-5 rounded-md text-sm font-medium whitespace-nowrap text-center capitalize transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
              isFormValid 
                ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                : 'bg-muted text-muted-foreground cursor-not-allowed'
            }`}
            aria-label="Proceed to next step"
          >
            {editingProduct ? 'Update' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
};

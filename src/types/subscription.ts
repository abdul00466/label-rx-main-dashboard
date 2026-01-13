
export interface PlanOption {
  id: string;
  title: string;
  price: string;
  features: Array<{ text: string; isBold?: boolean }>;
}

export interface AddOnOption {
  id: string;
  title: string;
  price: string;
  description: string;
}

export interface FormData {
  productName: string;
  industry: string;
  labelImage: File | null;
}

export interface SubscriptionData {
  plan: PlanOption;
  addOns: AddOnOption[];
}

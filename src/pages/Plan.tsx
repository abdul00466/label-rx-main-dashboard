import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Check, Clock, Globe, Zap, Building, MessageCircle } from 'lucide-react';

const Plan: React.FC = () => {
  const [selectedPlan, setSelectedPlan] = useState<string>('core');

  const currentPlan = {
    name: 'Core Filing',
    price: 149,
    type: 'one-time',
    status: 'active'
  };

  const availablePlans = [
    {
      id: 'core',
      name: 'Core Filing',
      price: 149,
      type: 'one-time',
      recommended: true,
      features: [
        'Filing completed in 3-5 business days',
        'FDA product registration',
        'Guided, self-serve process',
        'Email support included'
      ]
    },
    {
      id: 'renewal',
      name: 'Renewal Filing',
      price: 99,
      type: 'one-time',
      recommended: false,
      features: [
        'Filing completed in 3-5 business days'
      ]
    }
  ];

  const addOns = [
    {
      id: 'expedited',
      name: 'Expedited Filing',
      price: 49,
      icon: <Zap className="w-5 h-5" />,
      description: 'Get your filing processed in 48-72 hours from submission'
    },
    {
      id: 'translation',
      name: 'Label Translation Support',
      price: 25,
      icon: <Globe className="w-5 h-5" />,
      description: 'Multi-language label formatting & compliance'
    }
  ];

  const handleSelectPlan = (planId: string) => {
    setSelectedPlan(planId);
  };

  const handleAddOnSelect = (addOnId: string) => {
    // Implementation for add-on selection
  };

  const handleTalkToUs = () => {
    window.open('https://labelrx.co/contact', '_blank');
  };

  return (
    <DashboardLayout activeMenuItem="plan">
      <div className="w-full h-full flex flex-col">
        <div className="p-6 pb-0">
          <h1 className="text-2xl font-semibold text-foreground">Pricing Information</h1>
          <p className="text-muted-foreground mt-2">One-time fees for each label filing</p>
        </div>
        
        <ScrollArea className="flex-1 p-6">
          <div className="space-y-8 pr-4">
            {/* Filing Options */}

            {/* Available Plan Detail */}
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-4">Filing Options</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {availablePlans.map((plan) => (
                  <Card 
                    key={plan.id}
                    className={`relative ${plan.recommended ? 'border-primary ring-1 ring-primary/20' : ''}`}
                  >
                    {plan.recommended && (
                      <div className="absolute -top-3 left-4">
                        <Badge className="bg-primary text-primary-foreground">
                          Popular
                        </Badge>
                      </div>
                    )}
                    <CardHeader className="text-center">
                      <div className="text-primary font-medium text-sm mb-2">
                        {plan.name}
                      </div>
                      <div className="text-3xl font-bold text-foreground">
                        ${plan.price} <span className="text-base font-normal text-muted-foreground">per filing</span>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <ul className="space-y-3 mb-6">
                        {plan.features.map((feature, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <div className="w-4 h-4 rounded-full bg-primary/10 flex items-center justify-center mt-0.5">
                              <div className="w-2 h-2 rounded-full bg-primary"></div>
                            </div>
                            <span className="text-sm text-muted-foreground">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Optional Add-Ons */}
            <div>
              <h2 className="text-lg font-semibold text-foreground mb-4">Optional Add-Ons</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {addOns.map((addOn) => (
                  <Card key={addOn.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-6">
                      <div className="text-center mb-4">
                        <div className="text-2xl font-bold text-primary mb-2">
                          +${addOn.price}
                        </div>
                        <div className="flex items-center justify-center gap-2 mb-2">
                          {addOn.icon}
                          <h3 className="font-semibold text-foreground">{addOn.name}</h3>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {addOn.description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {/* Bulk & Enterprise Pricing */}
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="text-center mb-4">
                      <div className="flex items-center justify-center mb-3">
                        <Building className="w-8 h-8 text-primary" />
                      </div>
                      <h3 className="font-semibold text-foreground mb-2">Bulk & Enterprise Pricing</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Filing 5 or more products? We offer custom pricing and white-glove onboarding for agencies, exporters, and high-volume brands.
                      </p>
                    </div>
                    <Button 
                      variant="default" 
                      className="w-full"
                      onClick={handleTalkToUs}
                    >
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Talk To Us
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </ScrollArea>
      </div>
    </DashboardLayout>
  );
};

export default Plan;
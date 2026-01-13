import React, { useState, useEffect } from 'react';
import { Eye, User, Calendar, AlertCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Product {
  id: string;
  product_name: string;
  industry: string;
  created_at: string;
  status: string;
  label_image_url?: string;
  user_id: string;
  assigned_reviewer_id?: string;
  assigned_at?: string;
  submitter_email?: string;
  submitter_name?: string;
  reviewer_name?: string;
}

interface AssignableUser {
  user_id: string;
  name: string;
  email: string;
}

export const AllLabelsView: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [assignableUsers, setAssignableUsers] = useState<AssignableUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load all products
      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (productsError) {
        console.error('Error loading products:', productsError);
        toast({
          title: "Error loading products",
          description: productsError.message,
          variant: "destructive"
        });
        return;
      }

      // Load all profiles to map user info
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, name, email');

      if (profilesError) {
        console.error('Error loading profiles:', profilesError);
      }

      // Create a map of user_id to profile info
      const profilesMap = new Map();
      if (profilesData) {
        profilesData.forEach(profile => {
          profilesMap.set(profile.user_id, profile);
        });
      }

      // Transform the data
      const transformedProducts: Product[] = productsData.map(item => {
        const submitterProfile = profilesMap.get(item.user_id);
        const reviewerProfile = item.assigned_reviewer_id ? profilesMap.get(item.assigned_reviewer_id) : null;
        
        return {
          id: item.id,
          product_name: item.product_name,
          industry: item.industry,
          created_at: item.created_at,
          status: item.status,
          label_image_url: item.label_image_url,
          user_id: item.user_id,
          assigned_reviewer_id: item.assigned_reviewer_id,
          assigned_at: item.assigned_at,
          submitter_email: submitterProfile?.email || 'Unknown',
          submitter_name: submitterProfile?.name || `User ${item.user_id.slice(0, 8)}`,
          reviewer_name: reviewerProfile?.name || null
        };
      });

      setProducts(transformedProducts);

      // Load assignable users (active reviewers and all admins)
      const { data: assignableUsersData, error: assignableUsersError } = await supabase
        .from('profiles')
        .select('user_id, name, email, role, active')
        .or('role.eq.admin,and(role.eq.reviewer,active.eq.true)');

      if (assignableUsersError) {
        console.error('Error loading assignable users:', assignableUsersError);
        toast({
          title: "Error loading assignable users",
          description: assignableUsersError.message,
          variant: "destructive"
        });
        return;
      }

      setAssignableUsers(assignableUsersData || []);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Error",
        description: "Failed to load data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const assignReviewer = async (productId: string, reviewerId: string) => {
    try {
      setAssigning(productId);

      const { data: currentUser } = await supabase.auth.getUser();
      if (!currentUser.user) {
        throw new Error('No authenticated user');
      }

      // Update product with assignment
      const { error: updateError } = await supabase
        .from('products')
        .update({
          assigned_reviewer_id: reviewerId,
          assigned_by: currentUser.user.id,
          assigned_at: new Date().toISOString(),
          status: 'assigned' // Changed from 'under-review' to 'assigned'
        })
        .eq('id', productId);

      if (updateError) {
        throw updateError;
      }

      // Create assignment record
      const { error: assignmentError } = await supabase
        .from('label_assignments')
        .insert({
          product_id: productId,
          reviewer_id: reviewerId,
          assigned_by: currentUser.user.id,
          status: 'assigned' // Changed from 'under-review' to 'assigned'
        });

      if (assignmentError) {
        throw assignmentError;
      }

      // Send notification email
      const assignedUser = assignableUsers.find(u => u.user_id === reviewerId);
      const product = products.find(p => p.id === productId);
      
      if (assignedUser && product) {
        await supabase.functions.invoke('send-assignment-notification', {
          body: {
            reviewer_email: assignedUser.email,
            reviewer_name: assignedUser.name,
            product_name: product.product_name,
            industry: product.industry
          }
        });
      }

      toast({
        title: "Assignment successful",
        description: `Label assigned to ${assignedUser?.name}`,
      });

      // Reload data
      loadData();
    } catch (error) {
      console.error('Error assigning reviewer:', error);
      toast({
        title: "Assignment failed",
        description: error instanceof Error ? error.message : "Failed to assign reviewer",
        variant: "destructive"
      });
    } finally {
      setAssigning(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'waiting-review':
        return <Badge variant="secondary"><AlertCircle className="w-3 h-3 mr-1" />Waiting Review</Badge>;
      case 'assigned':
        return <Badge variant="default"><User className="w-3 h-3 mr-1" />Assigned</Badge>;
      case 'under-review':
        return <Badge variant="default"><User className="w-3 h-3 mr-1" />Under Review</Badge>;
      case 'approved':
        return <Badge variant="default" className="bg-green-100 text-green-800">Approved</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg">Loading all labels...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">All Submitted Labels</h2>
          <p className="text-muted-foreground">Manage label assignments and review status</p>
        </div>
        <div className="text-sm text-muted-foreground">
          Total: {products.length} labels
        </div>
      </div>

      <div className="grid gap-4">
        {products.map((product) => (
          <Card key={product.id} className="p-4">
            <div className="flex flex-col space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Product Info */}
                <div>
                  <h3 className="font-semibold">{product.product_name}</h3>
                  <p className="text-sm text-muted-foreground">{product.industry}</p>
                  <div className="flex items-center gap-1 mt-1">
                    <Calendar className="w-3 h-3" />
                    <span className="text-xs text-muted-foreground">
                      {new Date(product.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Submitter Info */}
                <div>
                  <p className="text-sm font-medium">Submitted by</p>
                  <p className="text-sm">{product.submitter_name}</p>
                  <p className="text-xs text-muted-foreground">{product.submitter_email}</p>
                </div>

                {/* Status & Assignment */}
                <div>
                  <div className="mb-2">{getStatusBadge(product.status)}</div>
                  {product.reviewer_name && (
                    <p className="text-sm text-muted-foreground">
                      Assigned to: {product.reviewer_name}
                    </p>
                  )}
                  {product.assigned_at && (
                    <p className="text-xs text-muted-foreground">
                      Assigned: {new Date(product.assigned_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>

              {/* Actions - Separate row for better mobile experience */}
              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border">
                {product.label_image_url && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(product.label_image_url, '_blank')}
                    className="flex-shrink-0 sm:w-auto"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    View Label
                  </Button>
                )}
                
                {(product.status === 'waiting-review' || product.status === 'assigned') && (
                  <div className="flex-1 sm:max-w-xs">
                    <Select
                      onValueChange={(reviewerId) => assignReviewer(product.id, reviewerId)}
                      disabled={assigning === product.id}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={product.status === 'assigned' ? "Reassign Reviewer" : "Assign Reviewer"} />
                      </SelectTrigger>
                      <SelectContent>
                        {assignableUsers.map((user) => (
                          <SelectItem key={user.user_id} value={user.user_id}>
                            {user.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {products.length === 0 && (
        <Card className="p-8 text-center">
          <CardHeader>
            <CardTitle>No Labels Submitted</CardTitle>
            <CardDescription>
              No labels have been submitted for review yet.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
};
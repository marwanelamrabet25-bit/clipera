/** Types CRM partagés entre le serveur et l'interface. */
export type FollowUpItem = {
  id: string;
  title: string;
  notes: string;
  type: string;
  status: string;
  dueAt: string;
  completedAt: string | null;
  sequence: number;
  prospectId: string;
  companyId: string;
  company: string;
  city: string | null;
  phone: string | null;
  email: string | null;
  statusLabel: string | null;
  doNotContact: boolean;
};

export type DepositApprovalState = 'pending' | 'approved' | 'rejected';
export type DepositStatusData = {
  state: DepositApprovalState;
  amount: number;
  productName: string;
  payerName: string;
  requestedAtLabel: string;
  approvedAtLabel?: string;
};

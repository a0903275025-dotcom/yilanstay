export function calcFinance(booking: any) {
  const total = Number(booking?.totalAmount || 0);
  // deposit = 20% of total
  const deposit = Math.round(total * 0.2);
  // balance = 80% of total
  const balance = Math.round(total * 0.8);
  // platformFee = 10% of total
  const platformFee = Math.round(total * 0.1);
  // ownerNet = total - platformFee
  const ownerNet = total - platformFee;

  return {
    total,
    deposit,
    balance,
    platformFee,
    ownerNet,
  };
}

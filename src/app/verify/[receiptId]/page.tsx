import AppShell from '@/components/shell/AppShell';
import VerifyReceiptView from '@/components/views/VerifyReceiptView';

export default async function VerifyReceiptPage({
  params,
}: {
  params: Promise<{ receiptId: string }>;
}) {
  const { receiptId } = await params;
  return (
    <AppShell>
      <VerifyReceiptView receiptIdParam={receiptId} />
    </AppShell>
  );
}

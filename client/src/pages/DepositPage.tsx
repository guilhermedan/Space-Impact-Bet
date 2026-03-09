import { useState } from "react";
import { useDeposits, useCreateDeposit, useSimulatePayment } from "@/hooks/use-deposits";
import { QRCodeSVG } from "qrcode.react";
import { TopNav, BottomNav } from "@/components/Navigation";
import { NeonButton, NeonCard, NeonInput } from "@/components/NeonUI";
import { formatMoney } from "@/lib/format";
import { Loader2, QrCode, CheckCircle2, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DepositPage() {
  const [amount, setAmount] = useState("");
  const { data: deposits, isLoading } = useDeposits();
  const createDeposit = useCreateDeposit();
  const simulatePayment = useSimulatePayment();
  const { toast } = useToast();

  const activeDeposit = deposits?.find(d => d.status === "pending");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) return;

    createDeposit.mutate(Math.floor(val * 100), {
      onSuccess: () => {
        toast({ title: "PIX generated", description: "Scan to pay." });
        setAmount("");
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  const handleSimulate = (id: number) => {
    simulatePayment.mutate(id, {
      onSuccess: () => {
        toast({ title: "Payment Confirmed!", description: "Credits added to your account." });
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  return (
    <div className="mobile-container flex flex-col pb-20 scanline">
      <TopNav />
      
      <div className="p-4 flex-1 overflow-y-auto">
        <h2 className="font-display text-2xl text-white mb-6 text-shadow-neon-primary">
          ADD CREDITS
        </h2>

        {activeDeposit ? (
          <NeonCard variant="primary" className="text-center">
            <h3 className="text-lg text-white font-display mb-2">AWAITING PAYMENT</h3>
            <p className="text-muted-foreground text-sm mb-6">
              Complete your PIX payment to receive credits.
            </p>

            <div className="bg-white p-4 rounded-lg inline-block mb-4 shadow-[0_0_20px_rgba(255,255,255,0.2)]">
              <QRCodeSVG 
                value={activeDeposit.qrCode || "MOCK_QR_CODE"} 
                size={200}
                level="H"
              />
            </div>
            
            <div className="text-3xl text-secondary font-display text-shadow-neon-secondary mb-6">
              {formatMoney(activeDeposit.amount)}
            </div>

            <div className="space-y-3">
              <NeonButton 
                variant="secondary" 
                fullWidth
                onClick={() => handleSimulate(activeDeposit.id)}
                disabled={simulatePayment.isPending}
              >
                {simulatePayment.isPending ? "VERIFYING..." : "SIMULATE WOOVI PAYMENT"}
              </NeonButton>
              
              <p className="text-xs text-muted-foreground">
                For development testing, use the button above to fake a successful Woovi PIX payment.
              </p>
            </div>
          </NeonCard>
        ) : (
          <NeonCard className="mb-8">
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-wider mb-2 block font-display">
                  Amount to Deposit (BRL)
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">R$</span>
                  <NeonInput 
                    type="number"
                    step="0.01"
                    min="1"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="pl-10"
                    placeholder="10.00"
                    required
                  />
                </div>
              </div>

              <NeonButton 
                type="submit" 
                fullWidth
                disabled={createDeposit.isPending}
              >
                {createDeposit.isPending ? <Loader2 className="animate-spin mx-auto" /> : "GENERATE PIX"}
              </NeonButton>
            </form>
          </NeonCard>
        )}

        <div className="mt-8">
          <h3 className="font-display text-sm text-muted-foreground mb-4">RECENT TRANSACTIONS</h3>
          {isLoading ? (
            <Loader2 className="animate-spin text-primary mx-auto" />
          ) : (
            <div className="space-y-2">
              {deposits?.filter(d => d.status !== 'pending').slice(0, 5).map(dep => (
                <div key={dep.id} className="bg-card border border-muted p-3 rounded flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="text-secondary w-5 h-5" />
                    <div>
                      <div className="text-sm text-white font-sans font-medium">PIX Deposit</div>
                      <div className="text-xs text-muted-foreground">{new Date(dep.createdAt || "").toLocaleDateString()}</div>
                    </div>
                  </div>
                  <div className="text-secondary font-display">
                    +{formatMoney(dep.amount)}
                  </div>
                </div>
              ))}
              {(!deposits || deposits.length === 0) && (
                <p className="text-center text-muted-foreground text-sm py-4">No transactions found.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <BottomNav />
    </div>
  );
}

import { Wrench } from "lucide-react";

export default function Report() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-md mx-auto space-y-6">
      <div className="h-24 w-24 bg-primary/10 rounded-full flex items-center justify-center mb-2">
        <Wrench className="h-10 w-10 text-primary" />
      </div>
      <h1 className="text-3xl font-bold tracking-tight">در دست ساخت</h1>
      <p className="text-muted-foreground text-lg">
        سیستم تیکتینگ و گزارش مشکلات در فاز دوم توسعه راه‌اندازی خواهد شد.
      </p>
    </div>
  );
}
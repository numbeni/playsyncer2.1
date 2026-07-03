import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-[80vh] w-full flex items-center justify-center p-4">
      <Card className="w-full max-w-md mx-4 border-border/50 hover-elevate">
        <CardContent className="pt-6 text-center space-y-4">
          <div className="flex justify-center mb-4">
            <div className="p-4 bg-destructive/10 rounded-full">
              <AlertCircle className="h-12 w-12 text-destructive" />
            </div>
          </div>
          
          <h1 className="text-2xl font-bold text-foreground">صفحه مورد نظر یافت نشد</h1>

          <p className="text-sm text-muted-foreground leading-relaxed">
            متأسفانه صفحه‌ای که به دنبال آن بودید یافت نشد. ممکن است حذف شده باشد یا آدرس را اشتباه وارد کرده باشید.
          </p>

          <Link href="/">
            <Button className="mt-4 w-full">
              بازگشت به داشبورد
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
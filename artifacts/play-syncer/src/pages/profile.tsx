import { useGetAdminMe, getGetAdminMeQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Mail, Phone, Calendar, Shield, User as UserIcon } from "lucide-react";

export default function Profile() {
  const { data: admin, isLoading } = useGetAdminMe({ query: { queryKey: getGetAdminMeQueryKey() } });

  const initials = admin ? `${admin.firstName[0]}${admin.lastName[0]}` : "";

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Skeleton className="h-10 w-48 mb-6" />
        <Card>
          <CardContent className="p-8">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <Skeleton className="h-24 w-24 rounded-full" />
              <div className="space-y-3 text-center sm:text-right w-full sm:w-auto">
                <Skeleton className="h-8 w-48 mx-auto sm:mx-0" />
                <Skeleton className="h-5 w-24 mx-auto sm:mx-0" />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10">
              {[1, 2, 3, 4].map(i => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!admin) return null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">پروفایل کاربری</h1>
        <p className="text-muted-foreground mt-1">اطلاعات حساب مدیریت شما</p>
      </div>

      <Card className="border-border/50 overflow-hidden">
        <div className="h-32 bg-primary/10 relative">
          <div className="absolute -bottom-12 right-8 p-1 bg-card rounded-full">
            <Avatar className="h-24 w-24 border-4 border-card">
              <AvatarFallback className="bg-primary text-primary-foreground text-3xl font-bold">{initials}</AvatarFallback>
            </Avatar>
          </div>
        </div>
        <CardContent className="p-8 pt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold">{admin.firstName} {admin.lastName}</h2>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20">
                  {admin.role === "SUPER_ADMIN" ? "مدیر ارشد" : "مدیر"}
                </Badge>
                {admin.isActive && (
                  <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20">
                    حساب فعال
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-10">
            <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/50 border border-border/50">
              <div className="p-2 bg-background rounded-md shadow-sm">
                <Mail className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">ایمیل</p>
                <p className="font-medium" dir="ltr">{admin.email}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/50 border border-border/50">
              <div className="p-2 bg-background rounded-md shadow-sm">
                <Phone className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">شماره تماس</p>
                <p className="font-medium" dir="ltr">{admin.phone || "ثبت نشده"}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/50 border border-border/50">
              <div className="p-2 bg-background rounded-md shadow-sm">
                <Shield className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">سطح دسترسی</p>
                <p className="font-medium">Level {admin.accessLevel || 1}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-lg bg-secondary/50 border border-border/50">
              <div className="p-2 bg-background rounded-md shadow-sm">
                <Calendar className="h-5 w-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">تاریخ عضویت</p>
                <p className="font-medium" dir="ltr">
                  {new Date(admin.createdAt).toLocaleDateString('fa-IR')}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
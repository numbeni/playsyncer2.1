import { useGetGames, getGetGamesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Search, Image as ImageIcon, Gamepad2 } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { useState } from "react";

export default function Games() {
  const { data: games, isLoading } = useGetGames({ query: { queryKey: getGetGamesQueryKey() } });
  const [search, setSearch] = useState("");

  const filteredGames = games?.filter(game => 
    game.title.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">بازی‌ها</h1>
          <p className="text-muted-foreground mt-1">مدیریت و مشاهده تمامی عناوین ثبت شده</p>
        </div>
        <div className="relative w-full md:w-72">
          <Search className="absolute right-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="جستجوی بازی..." 
            className="pr-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
            <Card key={i} className="overflow-hidden border-border/50">
              <Skeleton className="w-full aspect-[16/9] rounded-none" />
              <CardContent className="p-4 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/4" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredGames.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-card border border-border rounded-xl">
          <Gamepad2 className="h-12 w-12 text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-xl font-semibold">موردی یافت نشد</h3>
          <p className="text-muted-foreground mt-2">با این عبارت جستجو بازی‌ای وجود ندارد.</p>
        </div>
      ) : (
        <motion.div 
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ staggerChildren: 0.05 }}
        >
          {filteredGames.map((game, index) => (
            <motion.div 
              key={game.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link href={`/games/${game.id}/accounts`} className="block h-full">
                <Card className="h-full overflow-hidden border-border/50 hover:border-primary/50 hover:shadow-md transition-all duration-300 group bg-card">
                  <div className="aspect-[16/9] w-full bg-muted relative overflow-hidden flex items-center justify-center">
                    {game.imageUrl ? (
                      <img 
                        src={game.imageUrl} 
                        alt={game.title} 
                        className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" 
                      />
                    ) : (
                      <ImageIcon className="h-10 w-10 text-muted-foreground/30" />
                    )}
                    <div className="absolute top-2 right-2">
                      <Badge variant={game.isActive ? "default" : "secondary"} className={game.isActive ? "bg-primary text-primary-foreground" : ""}>
                        {game.isActive ? "فعال" : "غیرفعال"}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-primary transition-colors">{game.title}</h3>
                    <p className="text-xs text-muted-foreground mt-2 font-mono" dir="ltr">{game.id.substring(0, 8)}...</p>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}
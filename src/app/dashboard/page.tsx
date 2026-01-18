"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Users,
  DollarSign,
  Star,
  Plus,
  ReceiptText,
  Trophy,
  ClipboardList,
  CheckCircle2,
  Clock,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { players } from "@/lib/data";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import Link from 'next/link';

const dailyIncomeData = [
  { day: "Lun", income: 250 },
  { day: "Mar", income: 380 },
  { day: "Mié", income: 520 },
  { day: "Jue", income: 410 },
  { day: "Vie", income: 780 },
  { day: "Sáb", income: 950 },
  { day: "Dom", income: 640 },
];

const occupancyData = [{ name: "occupancy", value: 75, fill: "hsl(var(--primary))" }];

const upcomingBookings = [
    { court: 1, time: "14:00 - 15:30", players: "Juan Pérez + 3 otros", status: "Confirmado", statusIcon: <CheckCircle2 className="text-green-500" /> },
    { court: 3, time: "14:30 - 16:00", players: "Alicia Wong + 1 otro", status: "Pago Pendiente", statusIcon: <Clock className="text-yellow-500" /> },
    { court: 2, time: "15:00 - 16:30", players: "Robert King (Clase Privada)", status: "Confirmado", statusIcon: <CheckCircle2 className="text-green-500" /> },
    { court: 1, time: "16:00 - 17:30", players: "Torneo: Cuartos Open", status: "Torneo", statusIcon: <Trophy className="text-blue-500" /> },
]

const recentActivity = [
    { player: players[0], action: "Reserva de Cancha #882", date: "24 Oct, 09:15 AM", amount: 45.00 },
    { player: players[1], action: "Tienda: Pala de Pádel", date: "24 Oct, 10:30 AM", amount: 189.00 },
]

export default function DashboardPage() {
    const getPlayerImage = (avatarId: string | undefined) => {
        return PlaceHolderImages.find((img) => img.id === avatarId)?.imageUrl;
    };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            Bienvenido de nuevo, Admin
          </h1>
          <p className="text-muted-foreground">
            Esto es lo que está pasando en el club hoy.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Reserva Manual
          </Button>
          <Button variant="outline">
            <ReceiptText className="mr-2 h-4 w-4" />
            Nuevo Gasto
          </Button>
          <Button variant="outline">
            <Trophy className="mr-2 h-4 w-4" />
            Crear Torneo
          </Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Jugadores Activos
            </CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">124</div>
            <p className="text-xs text-green-600">+12%</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Tareas Pendientes
            </CardTitle>
            <ClipboardList className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">8</div>
            <Badge variant="destructive" className="text-xs">URGENTE</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ingresos Netos</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$1,240.00</div>
            <p className="text-xs text-muted-foreground">Meta Diaria</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Valoración del Club
            </CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">4.8</div>
            <div className="flex items-center">
                {[...Array(4)].map((_, i) => <Star key={i} className="h-4 w-4 text-yellow-400 fill-yellow-400" />)}
                <Star className="h-4 w-4 text-yellow-400 fill-yellow-400/50" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
             <Card>
                <CardHeader>
                    <CardTitle>Ocupación de Hoy</CardTitle>
                </CardHeader>
                <CardContent className="h-[250px] flex flex-col items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart 
                            innerRadius="70%" 
                            outerRadius="90%" 
                            data={occupancyData} 
                            startAngle={90} 
                            endAngle={-270}
                        >
                            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                            <RadialBar background dataKey="value" cornerRadius={10} />
                            <text
                                x="50%"
                                y="50%"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                className="fill-foreground text-4xl font-bold"
                            >
                                75%
                            </text>
                            <text
                                x="50%"
                                y="65%"
                                textAnchor="middle"
                                dominantBaseline="middle"
                                className="fill-muted-foreground text-sm"
                            >
                                RESERVADO
                            </text>
                        </RadialBarChart>
                    </ResponsiveContainer>
                    <div className="flex gap-4 text-sm text-muted-foreground">
                        <span>● 12 Reservas</span>
                        <span>● 4 Libres</span>
                    </div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Ingresos Diarios</CardTitle>
                     <CardDescription>Últimos 7 días</CardDescription>
                </CardHeader>
                <CardContent className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyIncomeData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="day" axisLine={false} tickLine={false} />
                    <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `$${value}`} />
                    <Tooltip
                        cursor={{ fill: 'hsl(var(--accent))', radius: 4 }}
                        contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        borderColor: "hsl(var(--border))",
                        borderRadius: "var(--radius)"
                        }}
                    />
                    <Bar dataKey="income" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
        <Card className="lg:col-span-1 h-fit">
            <CardHeader>
                <CardTitle>Próximos Turnos</CardTitle>
                <CardDescription>Próximas 6 horas</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {upcomingBookings.map((booking, index) => (
                    <div key={index} className="relative flex gap-4 pl-4">
                        <div className="absolute left-0 top-0 h-full w-1 rounded-full" style={{backgroundColor: 'hsl(var(--primary))'}}/>
                        <div>
                            <p className="font-bold text-sm text-primary">CANCHA {booking.court}</p>
                            <p className="font-semibold">{booking.players}</p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                {booking.statusIcon}
                                <span>{booking.status}</span>
                            </div>
                        </div>
                        <div className="ml-auto text-right flex-shrink-0">
                             <p className="font-mono text-sm">{booking.time}</p>
                             <Link href="#" className="text-primary font-semibold text-sm">DETALLES</Link>
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
      </div>

       <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Actividad Reciente de Jugadores</CardTitle>
          <Button variant="link" className="text-primary">Ver todo</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Jugador</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Monto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentActivity.map((activity, index) => (
                <TableRow key={index}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar>
                        <AvatarImage src={getPlayerImage(activity.player.avatar)} />
                        <AvatarFallback>
                          {activity.player.name.split(" ").map((n) => n[0]).join("")}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{activity.player.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{activity.action}</TableCell>
                  <TableCell>{activity.date}</TableCell>
                  <TableCell className="text-right font-mono">${activity.amount.toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

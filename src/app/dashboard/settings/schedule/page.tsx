'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft,
  Check,
  Clock,
  DollarSign,
  Loader2,
} from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { useFirestore } from '@/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';

const CLUB_ID = 'main-club-data';

// Types
type DayHours = { open: string; close: string; enabled: boolean };
type OpeningHours = {
  monday: DayHours;
  tuesday: DayHours;
  wednesday: DayHours;
  thursday: DayHours;
  friday: DayHours;
  saturday: DayHours;
  sunday: DayHours;
};

type ClubScheduleSettings = {
  openingHours: OpeningHours;
  slotDuration: 60 | 90;
  pricing: {
    normalRate: number;
    peakRate: number;
    classRate: number;
    ecoRate: number;
    peakHoursStart: string;
    peakHoursEnd: string;
  };
};

const initialHours: OpeningHours = {
  monday: { open: '09:00', close: '22:00', enabled: true },
  tuesday: { open: '09:00', close: '22:00', enabled: true },
  wednesday: { open: '09:00', close: '22:00', enabled: true },
  thursday: { open: '09:00', close: '22:00', enabled: true },
  friday: { open: '09:00', close: '22:00', enabled: true },
  saturday: { open: '10:00', close: '20:00', enabled: true },
  sunday: { open: '10:00', close: '18:00', enabled: false },
};

export default function ScheduleSettingsPage() {
  const [settings, setSettings] = useState<ClubScheduleSettings>({
    openingHours: initialHours,
    slotDuration: 90,
    pricing: {
      normalRate: 0,
      peakRate: 0,
      classRate: 0,
      ecoRate: 0,
      peakHoursStart: '18:00',
      peakHoursEnd: '22:00',
    },
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (!firestore) return;
    const fetchSettings = async () => {
      setIsLoading(true);
      const clubRef = doc(firestore, 'clubs', CLUB_ID);
      const clubSnap = await getDoc(clubRef);

      if (clubSnap.exists()) {
        const data = clubSnap.data();
        if (data) {
            setSettings(prev => ({
            ...prev,
            openingHours: data.openingHours || initialHours,
            slotDuration: data.slotDuration || 90,
            pricing: data.pricing || prev.pricing,
            }));
        }
      }
      setIsLoading(false);
    };

    fetchSettings();
  }, [firestore]);

  const handleHourChange = (day: keyof OpeningHours, field: 'open' | 'close', value: string) => {
    setSettings(prev => ({
      ...prev,
      openingHours: {
        ...prev.openingHours,
        [day]: { ...prev.openingHours[day], [field]: value },
      },
    }));
  };
  
  const handleDayToggle = (day: keyof OpeningHours, checked: boolean) => {
    setSettings(prev => ({
      ...prev,
      openingHours: {
        ...prev.openingHours,
        [day]: { ...prev.openingHours[day], enabled: checked },
      },
    }));
  };

  const handleSlotDurationChange = (value: string) => {
    setSettings(prev => ({ ...prev, slotDuration: parseInt(value, 10) as 60 | 90 }));
  };

  const handlePriceChange = (field: keyof ClubScheduleSettings['pricing'], value: string) => {
    const isNumberField = ['normalRate', 'peakRate', 'classRate', 'ecoRate'].includes(field);
    setSettings(prev => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        [field]: isNumberField ? Number(value) : value,
      },
    }));
  };


  const handleFinish = async () => {
    if (!firestore) {
      toast({ variant: 'destructive', title: 'Error', description: 'Firestore is not available.' });
      return;
    }
    setIsSaving(true);
    try {
      const clubRef = doc(firestore, 'clubs', CLUB_ID);
      await setDoc(clubRef, {
        openingHours: settings.openingHours,
        slotDuration: settings.slotDuration,
        pricing: settings.pricing,
      }, { merge: true });
      toast({ title: 'Éxito', description: 'La configuración de horarios y precios se ha guardado.' });
      router.push('/dashboard');
    } catch (error) {
      console.error('Error saving schedule settings:', error);
      toast({ variant: 'destructive', title: 'Error', description: 'No se pudo guardar la configuración.' });
    } finally {
      setIsSaving(false);
    }
  };

  const dayNames: { [key: string]: string } = {
    monday: 'Lunes',
    tuesday: 'Martes',
    wednesday: 'Miércoles',
    thursday: 'Jueves',
    friday: 'Viernes',
    saturday: 'Sábado',
    sunday: 'Domingo',
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div>
          <p className="text-sm text-muted-foreground">
            PASO 2 DE 2: CONFIGURACIÓN DE HORARIOS
          </p>
          <Progress value={100} className="h-2" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Horarios y Precios
            </h1>
            <p className="text-muted-foreground">
              Define los horarios de apertura, duración de los turnos y las tarifas.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/dashboard/settings" passHref>
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver
              </Button>
            </Link>
            <Button size="lg" onClick={handleFinish} disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
              Finalizar Configuración
            </Button>
          </div>
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <Card className="lg:col-span-2">
                <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                    <Clock className="h-5 w-5 text-primary" />
                    <span>Horarios de Apertura</span>
                </CardTitle>
                <CardDescription>
                    Selecciona los días y horas que el club estará abierto.
                </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                {(Object.keys(settings.openingHours) as Array<keyof OpeningHours>).map(day => (
                    <div key={day} className="flex items-center gap-4 p-3 rounded-md bg-muted/50">
                        <div className="flex items-center gap-2 w-32">
                            <Checkbox id={`${day}-enabled`} checked={settings.openingHours[day].enabled} onCheckedChange={(checked) => handleDayToggle(day, !!checked)} />
                            <Label htmlFor={`${day}-enabled`} className="font-semibold">{dayNames[day]}</Label>
                        </div>
                        <div className="flex items-center gap-2 flex-grow">
                            <Input type="time" value={settings.openingHours[day].open} onChange={e => handleHourChange(day, 'open', e.target.value)} disabled={!settings.openingHours[day].enabled} />
                            <span>-</span>
                            <Input type="time" value={settings.openingHours[day].close} onChange={e => handleHourChange(day, 'close', e.target.value)} disabled={!settings.openingHours[day].enabled} />
                        </div>
                    </div>
                ))}
                </CardContent>
            </Card>

            <div className="space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl">
                            <Clock className="h-5 w-5 text-primary" />
                            <span>Duración de Turnos</span>
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Select onValueChange={handleSlotDurationChange} defaultValue={String(settings.slotDuration)}>
                            <SelectTrigger>
                                <SelectValue placeholder="Seleccionar duración" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="60">1 hora</SelectItem>
                                <SelectItem value="90">1.5 horas</SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground mt-2">Duración por defecto para nuevas reservas.</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-xl">
                            <DollarSign className="h-5 w-5 text-primary" />
                            <span>Configuración de Precios</span>
                        </CardTitle>
                        <CardDescription>Define las tarifas para los diferentes turnos.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="normalRate">Tarifa Normal (€/turno)</Label>
                                <Input id="normalRate" type="number" placeholder="20" value={settings.pricing.normalRate || ''} onChange={e => handlePriceChange('normalRate', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="peakRate">Tarifa Pico (€/turno)</Label>
                                <Input id="peakRate" type="number" placeholder="25" value={settings.pricing.peakRate || ''} onChange={e => handlePriceChange('peakRate', e.target.value)} />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Horario Pico (Turnos Libres)</Label>
                            <div className="flex items-center gap-2 rounded-md bg-muted/50 p-3">
                                <Input type="time" value={settings.pricing.peakHoursStart} onChange={e => handlePriceChange('peakHoursStart', e.target.value)} className="bg-background" />
                                <span>-</span>
                                <Input type="time" value={settings.pricing.peakHoursEnd} onChange={e => handlePriceChange('peakHoursEnd', e.target.value)} className="bg-background" />
                            </div>
                        </div>
                        <div className="space-y-4 pt-4 border-t">
                             <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="classRate">Tarifa Turno Profe (€/hr)</Label>
                                    <Input id="classRate" type="number" placeholder="35" value={settings.pricing.classRate || ''} onChange={e => handlePriceChange('classRate', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="ecoRate">Tarifa Turno Eco (€/mes)</Label>
                                    <Input id="ecoRate" type="number" placeholder="70" value={settings.pricing.ecoRate || ''} onChange={e => handlePriceChange('ecoRate', e.target.value)} />
                                </div>
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground pt-2">Define las tarifas para Turnos Libres, Clases con Profesor y Abonos Mensuales (Eco).</p>
                    </CardContent>
                </Card>
            </div>
        </div>
      )}
    </div>
  );
}

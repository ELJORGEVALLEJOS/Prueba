'use client';

import { useEffect, useMemo, useState } from 'react';
import {
    fetchSubscriptionOffer,
    registerMerchant,
    type PublicSubscriptionOffer,
} from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { BrandMark } from '@/components/brand-mark';

type ServiceTier = 'basic' | 'premium';

type RegisteredMerchant = {
    name: string;
    slug: string;
    share_link: string;
    service_tier?: ServiceTier;
    verification_required?: boolean;
    email_sent?: boolean;
    preview_url?: string;
    subscription_required_after_login?: boolean;
    subscription_offer?: {
        name: string;
        amount_cents: number;
        currency: string;
        trial_days: number;
    };
};

function slugifyRestaurantName(value: string) {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .replace(/-{2,}/g, '-')
        .slice(0, 60);
}

function buildSlugSuggestions(name: string) {
    const baseSlug = slugifyRestaurantName(name);
    if (!baseSlug) {
        return [];
    }

    return Array.from(new Set([baseSlug, `${baseSlug}-menu`, `${baseSlug}-oficial`])).slice(0, 3);
}

function formatMoneyFromCents(value: number, currency = 'ARS') {
    return new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format((value || 0) / 100);
}

export default function RegisterPage() {
    const [currentStep, setCurrentStep] = useState<1 | 2>(1);
    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        whatsapp_phone: '',
        address: '',
        owner_full_name: '',
        admin_email: '',
        admin_password: '',
        service_tier: '' as '' | ServiceTier,
    });
    const [loading, setLoading] = useState(false);
    const [offerLoading, setOfferLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [slugWasEdited, setSlugWasEdited] = useState(false);
    const [errorSuggestedSlug, setErrorSuggestedSlug] = useState('');
    const [registeredMerchant, setRegisteredMerchant] = useState<RegisteredMerchant | null>(null);
    const [subscriptionOffer, setSubscriptionOffer] = useState<PublicSubscriptionOffer | null>(null);

    const slugSuggestions = buildSlugSuggestions(formData.name);
    const suggestedSlug = slugSuggestions[0] || '';
    const subscriptionPlan = subscriptionOffer?.plan;
    const premiumAvailable = Boolean(subscriptionOffer?.enabled && subscriptionPlan);
    const premiumMonthlyLabel =
        subscriptionPlan
            ? `${formatMoneyFromCents(subscriptionPlan.amount_cents, subscriptionPlan.currency)} / mes`
            : 'No disponible ahora';
    const premiumTrialLabel = subscriptionPlan
        ? `${subscriptionPlan.trial_days} días`
        : 'No disponible';
    const selectedServiceLabel =
        formData.service_tier === 'premium'
            ? 'Premium'
            : formData.service_tier === 'basic'
              ? 'Gratis'
              : '';
    const comparisonRows = [
        {
            feature: 'Costo inicial',
            basic: 'Gratis',
            premium: premiumAvailable ? premiumMonthlyLabel : 'No disponible ahora',
        },
        {
            feature: 'Tarjeta',
            basic: 'No se pide',
            premium: 'Se pide después del login',
        },
        {
            feature: 'Prueba gratis',
            basic: 'No aplica',
            premium: premiumAvailable ? premiumTrialLabel : 'No disponible',
        },
        {
            feature: 'Productos',
            basic: 'Hasta 10',
            premium: 'Ilimitados',
        },
        {
            feature: 'Categorías',
            basic: 'Hasta 3',
            premium: 'Ilimitadas',
        },
        {
            feature: 'Link público',
            basic: 'Sí',
            premium: 'Sí',
        },
        {
            feature: 'Logo y portada',
            basic: 'Sí',
            premium: 'Sí',
        },
        {
            feature: 'Horarios',
            basic: 'Sí',
            premium: 'Sí',
        },
        {
            feature: 'Pedido por WhatsApp',
            basic: 'Sí',
            premium: 'Sí',
        },
        {
            feature: 'Preview y publicación',
            basic: 'Sí',
            premium: 'Sí',
        },
        {
            feature: 'Explorar locales',
            basic: 'No',
            premium: 'Sí',
        },
        {
            feature: 'Billing y suscripción',
            basic: 'No',
            premium: 'Sí',
        },
        {
            feature: 'Soporte prioritario',
            basic: 'No',
            premium: 'Sí',
        },
        {
            feature: 'Funciones nuevas premium',
            basic: 'No',
            premium: 'Sí',
        },
    ];

    useEffect(() => {
        let active = true;

        async function loadOffer() {
            try {
                const offer = await fetchSubscriptionOffer();
                if (active) {
                    setSubscriptionOffer(offer);
                }
            } finally {
                if (active) {
                    setOfferLoading(false);
                }
            }
        }

        void loadOffer();
        return () => {
            active = false;
        };
    }, []);

    const registrationRequiresBillingLater = useMemo(
        () => formData.service_tier === 'premium' && premiumAvailable,
        [formData.service_tier, premiumAvailable],
    );

    const validateRegistrationForm = () => {
        if (!formData.service_tier) return 'Elige si quieres empezar con el servicio gratis o premium.';
        if (!formData.name.trim()) return 'Ingresa el nombre del negocio.';
        if (!formData.slug.trim()) return 'Ingresa el enlace público del catálogo.';
        if (!formData.whatsapp_phone.trim()) return 'Ingresa el WhatsApp del negocio.';
        if (!formData.owner_full_name.trim()) return 'Ingresa el nombre del responsable.';
        if (!formData.admin_email.trim()) return 'Ingresa el email de acceso.';
        if (!formData.admin_password.trim() || formData.admin_password.length < 6) {
            return 'La contraseña debe tener al menos 6 caracteres.';
        }
        if (formData.service_tier === 'premium' && !premiumAvailable) {
            return 'El servicio premium no está disponible por ahora. Usa el servicio gratis o intenta nuevamente más tarde.';
        }
        return '';
    };

    const handleContinue = () => {
        if (!formData.service_tier) {
            setError('Selecciona primero el servicio con el que quieres empezar.');
            return;
        }
        if (formData.service_tier === 'premium' && !premiumAvailable) {
            setError('El servicio premium no está disponible por ahora. Usa el servicio gratis o intenta nuevamente más tarde.');
            return;
        }
        setError('');
        setCurrentStep(2);
    };

    const submitRegistration = async () => {
        const validationError = validateRegistrationForm();
        if (validationError) {
            setError(validationError);
            return;
        }

        setLoading(true);
        setError('');
        setErrorSuggestedSlug('');

        try {
            const result = await registerMerchant({
                name: formData.name,
                slug: formData.slug,
                whatsapp_phone: formData.whatsapp_phone.trim(),
                address: formData.address.trim() || undefined,
                admin_email: formData.admin_email.trim().toLowerCase(),
                admin_password: formData.admin_password,
                admin_full_name: formData.owner_full_name.trim(),
                service_tier: formData.service_tier || undefined,
            });
            setRegisteredMerchant(result as RegisteredMerchant);
            setSuccess(true);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Ocurrio un error durante el registro';
            setError(message);
            setErrorSuggestedSlug(message.match(/\"([^\"]+)\"/)?.[1] || '');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await submitRegistration();
    };

    const handleNameChange = (value: string) => {
        const nextSuggestedSlug = slugifyRestaurantName(value);

        setFormData((current) => ({
            ...current,
            name: value,
            slug: slugWasEdited ? current.slug : nextSuggestedSlug,
        }));
    };

    const handleSlugChange = (value: string) => {
        setSlugWasEdited(true);
        setFormData((current) => ({
            ...current,
            slug: slugifyRestaurantName(value),
        }));
    };

    const applySuggestedSlug = (value: string) => {
        setSlugWasEdited(true);
        setFormData((current) => ({
            ...current,
            slug: value,
        }));
    };

    if (success && registeredMerchant) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center bg-black p-4 font-sans text-white sm:p-6">
                <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-zinc-900/50 p-6 text-center shadow-2xl backdrop-blur-sm sm:p-8">
                    <div className="flex justify-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full border border-green-500/30 bg-green-500/20">
                            <CheckCircle2 className="h-10 w-10 text-green-500" />
                        </div>
                    </div>
                    <h1 className="text-2xl font-bold text-white">Registro exitoso</h1>
                    <p className="text-zinc-400">
                        Tu negocio <strong>{registeredMerchant.name}</strong> ha sido creado.
                    </p>
                    <div className="space-y-2 rounded-xl border border-white/5 bg-black/40 p-4">
                        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
                            Tu link publico:
                        </p>
                        <p className="break-all font-mono text-sm text-amber-500">
                            {registeredMerchant.share_link}
                        </p>
                    </div>

                    {registeredMerchant.service_tier === 'premium' &&
                        registeredMerchant.subscription_required_after_login &&
                        registeredMerchant.subscription_offer && (
                            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-left">
                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                                    Servicio premium
                                </p>
                                <p className="mt-2 text-sm font-semibold text-white">
                                    {registeredMerchant.subscription_offer.name}
                                </p>
                                <p className="mt-1 text-xs text-emerald-200">
                                    Cuando verifiques tu cuenta y entres al panel, te pediremos una tarjeta para iniciar la prueba gratuita.
                                </p>
                                <p className="mt-1 text-xs text-emerald-200">
                                    Monto mensual: {formatMoneyFromCents(
                                        registeredMerchant.subscription_offer.amount_cents,
                                        registeredMerchant.subscription_offer.currency,
                                    )}
                                </p>
                                <p className="mt-1 text-xs text-emerald-200">
                                    Prueba gratis: {registeredMerchant.subscription_offer.trial_days} días.
                                </p>
                            </div>
                        )}

                    {registeredMerchant.service_tier === 'basic' && (
                        <div className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-4 text-left">
                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-300">
                                Servicio gratis
                            </p>
                            <p className="mt-2 text-sm text-blue-100">
                                Ya puedes entrar al panel y empezar a operar sin registrar tarjeta en este paso.
                            </p>
                        </div>
                    )}

                    {registeredMerchant.verification_required ? (
                        <div className="space-y-2 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
                            {(() => {
                                const hasPreviewUrl = Boolean(registeredMerchant.preview_url);
                                const verificationMessage = registeredMerchant.email_sent
                                    ? 'Revisa tu correo y verifica tu cuenta. La facturación se configura después, cuando entres al panel.'
                                    : hasPreviewUrl
                                      ? 'No se pudo enviar el correo automatico. Usa este enlace para verificar tu cuenta.'
                                      : 'No se pudo enviar el correo de verificacion. Reenviarlo desde login o contacta soporte.';

                                return (
                                    <p className="text-xs font-medium text-blue-400">
                                        {verificationMessage}
                                    </p>
                                );
                            })()}
                            {registeredMerchant.preview_url && (
                                <div className="space-y-2">
                                    <a
                                        href={registeredMerchant.preview_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center rounded-lg border border-blue-400/40 bg-blue-400/10 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-400/20"
                                    >
                                        Abrir enlace de verificacion
                                    </a>
                                    <p className="break-all text-[11px] text-blue-300">
                                        {registeredMerchant.preview_url}
                                    </p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                            <p className="text-xs font-medium text-emerald-400">
                                {registeredMerchant.service_tier === 'premium'
                                    ? 'Tu cuenta quedó activa. Cuando entres al panel configuraremos la facturación.'
                                    : 'Tu cuenta quedó activa. Ya puedes entrar al panel y operar con el servicio gratis.'}
                            </p>
                        </div>
                    )}

                    <div className="flex flex-col gap-3 pt-4">
                        <Link href="/login">
                            <Button className="h-12 w-full rounded-xl bg-white font-bold text-black hover:bg-zinc-200">
                                Ir a mi panel
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-black p-4 font-sans text-white sm:p-6">
            <main className="flex w-full max-w-2xl flex-col space-y-6 py-6 sm:space-y-8 sm:py-10">
                <Link
                    href="/"
                    className="inline-flex w-fit items-center text-zinc-500 transition-colors hover:text-zinc-300"
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver
                </Link>

                <div className="w-full rounded-3xl border border-white/10 bg-zinc-900/50 p-5 shadow-2xl backdrop-blur-sm sm:p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <BrandMark size={48} className="h-12 w-12" />
                        <div>
                            <h1 className="text-xl font-bold text-white">Registrar negocio</h1>
                            <p className="text-xs text-zinc-500 text-balance">
                                Primero eliges el servicio. Después completas los datos del catálogo.
                            </p>
                        </div>
                    </div>

                    <div className="mb-6 grid gap-3 sm:grid-cols-2">
                        <div className={`rounded-2xl border px-4 py-3 ${currentStep === 1 ? 'border-white bg-white/10' : 'border-white/10 bg-black/20'}`}>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Paso 1</p>
                            <p className="mt-1 text-sm font-semibold text-white">Elegir servicio</p>
                        </div>
                        <div className={`rounded-2xl border px-4 py-3 ${currentStep === 2 ? 'border-white bg-white/10' : 'border-white/10 bg-black/20'}`}>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Paso 2</p>
                            <p className="mt-1 text-sm font-semibold text-white">Datos del negocio</p>
                        </div>
                    </div>

                    {currentStep === 1 ? (
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <p className="text-lg font-bold text-white">Elige cómo quieres empezar</p>
                                <p className="text-sm text-zinc-400">
                                    El servicio gratis te deja publicar algo simple. El premium activa la prueba gratis y desbloquea la operación completa.
                                </p>
                            </div>

                            <div className="space-y-4">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFormData((current) => ({ ...current, service_tier: 'basic' }));
                                        setError('');
                                    }}
                                    className={`rounded-3xl border p-5 text-left transition ${formData.service_tier === 'basic' ? 'border-white bg-white/10' : 'border-white/10 bg-black/30 hover:border-white/20 hover:bg-white/5'}`}
                                >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                            <p className="text-lg font-bold text-white">Gratis</p>
                                            <p className="mt-1 text-sm text-zinc-400">Para probar el producto y operar un catálogo simple sin tarjeta.</p>
                                        </div>
                                        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-300">
                                            Sin tarjeta
                                        </span>
                                    </div>
                                    <div className="mt-4 grid gap-2 text-sm text-zinc-200">
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            1 negocio con catálogo público y pedido por WhatsApp.
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            Hasta 10 productos y hasta 3 categorías.
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            Logo, portada, horarios, preview antes de publicar y operación básica.
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-zinc-400">
                                            Sin explorar locales, sin billing comercial y sin soporte prioritario.
                                        </div>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        if (!premiumAvailable) return;
                                        setFormData((current) => ({ ...current, service_tier: 'premium' }));
                                        setError('');
                                    }}
                                    disabled={!premiumAvailable}
                                    className={`rounded-3xl border p-5 text-left transition ${formData.service_tier === 'premium' ? 'border-amber-400 bg-amber-500/10' : premiumAvailable ? 'border-white/10 bg-black/30 hover:border-amber-500/30 hover:bg-amber-500/5' : 'cursor-not-allowed border-white/5 bg-black/20 opacity-60'}`}
                                >
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                            <p className="text-lg font-bold text-white">Premium</p>
                                            <p className="mt-1 text-sm text-zinc-400">Para operar con todo habilitado. La tarjeta se pide después del login.</p>
                                        </div>
                                        <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                                            14 días gratis
                                        </span>
                                    </div>
                                    <div className="mt-4 grid gap-2 text-sm text-zinc-200">
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            1 negocio comercial completo con productos y categorías ilimitadas.
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            Billing, tarjeta, prueba gratis, cobro recurrente e historial de eventos.
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            Explorar locales, operación completa y beneficios comerciales avanzados.
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            Soporte prioritario y acceso a todo lo nuevo que sumemos al plan premium.
                                        </div>
                                    </div>
                                    {subscriptionPlan ? (
                                        <p className="mt-4 text-sm text-amber-200">
                                            {subscriptionPlan.name} · {formatMoneyFromCents(subscriptionPlan.amount_cents, subscriptionPlan.currency)} / mes
                                        </p>
                                    ) : (
                                        <p className="mt-4 text-sm text-zinc-500">El premium se habilitará cuando el plan comercial esté disponible.</p>
                                    )}
                                </button>
                            </div>

                            <div className="rounded-3xl border border-white/10 bg-black/30 p-4 sm:p-5">
                                <div className="space-y-1">
                                    <p className="text-sm font-bold text-white">Comparativo completo</p>
                                    <p className="text-xs text-zinc-500">
                                        Mira exactamente qué cambia entre el servicio gratis y el premium.
                                    </p>
                                </div>
                                <div className="mt-4 space-y-3">
                                    {comparisonRows.map((row) => (
                                        <div
                                            key={row.feature}
                                            className="rounded-2xl border border-white/10 bg-black/20 p-3"
                                        >
                                            <p className="text-sm font-semibold text-white">{row.feature}</p>
                                            <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                                                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
                                                        Gratis
                                                    </p>
                                                    <p className="mt-1 text-sm text-zinc-300">{row.basic}</p>
                                                </div>
                                                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-3">
                                                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                                                        Premium
                                                    </p>
                                                    <p className="mt-1 text-sm text-amber-100">{row.premium}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {offerLoading ? (
                                <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-xs text-zinc-400">
                                    Cargando condiciones del servicio premium...
                                </div>
                            ) : null}

                            {error && (
                                <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">{error}</div>
                            )}

                            <Button
                                type="button"
                                onClick={handleContinue}
                                className="h-12 w-full rounded-xl bg-white font-bold text-black hover:bg-zinc-200"
                            >
                                Seleccionar y continuar
                            </Button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Servicio seleccionado</p>
                                        <p className="mt-1 text-base font-bold text-white">{selectedServiceLabel}</p>
                                        <p className="mt-1 text-sm text-zinc-400">
                                            {formData.service_tier === 'premium'
                                                ? 'La tarjeta se pedirá dentro del panel para activar la prueba gratis.'
                                                : 'Empiezas sin tarjeta, con límites del plan gratis.'}
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setCurrentStep(1);
                                            setError('');
                                        }}
                                        className="border-white/10 bg-white/5 text-white hover:bg-white/10"
                                    >
                                        Cambiar
                                    </Button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="name" className="text-zinc-400 text-xs ml-1">Nombre del negocio</Label>
                                    <Input id="name" required placeholder="Mi negocio" value={formData.name} onChange={(e) => handleNameChange(e.target.value)} className="bg-black/40 border-white/10 text-white h-11 rounded-xl focus:ring-amber-500/50" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="whatsapp" className="text-zinc-400 text-xs ml-1">WhatsApp del negocio</Label>
                                    <Input id="whatsapp" required placeholder="+54911..." value={formData.whatsapp_phone} onChange={(e) => setFormData({ ...formData, whatsapp_phone: e.target.value })} className="bg-black/40 border-white/10 text-white h-11 rounded-xl focus:ring-amber-500/50" />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="slug" className="text-zinc-400 text-xs ml-1">Enlace público de tu catálogo</Label>
                                <Input id="slug" required placeholder="se genera automáticamente" value={formData.slug} onChange={(e) => handleSlugChange(e.target.value)} className="bg-black/40 border-white/10 text-white h-11 rounded-xl focus:ring-amber-500/50" />
                                <div className="space-y-2 pt-1">
                                    <p className="text-[11px] text-zinc-500">Se genera desde el nombre del negocio. Puedes cambiarlo si quieres.</p>
                                    <p className="text-[11px] text-zinc-500">URL pública: <span className="font-mono text-zinc-300">menu.daltrishop.com/m/{formData.slug || 'tu-catalogo'}</span></p>
                                    {suggestedSlug && formData.slug !== suggestedSlug && (
                                        <p className="text-[11px] text-amber-400">Sugerencia principal: <button type="button" className="underline underline-offset-2" onClick={() => applySuggestedSlug(suggestedSlug)}>{suggestedSlug}</button></p>
                                    )}
                                    {slugSuggestions.length > 1 && (
                                        <div className="flex flex-wrap gap-2">
                                            {slugSuggestions.filter((option) => option !== formData.slug).map((option) => (
                                                <button key={option} type="button" onClick={() => applySuggestedSlug(option)} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 hover:bg-white/10">
                                                    {option}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="owner_full_name" className="text-zinc-400 text-xs ml-1">Nombre del responsable</Label>
                                <Input id="owner_full_name" required placeholder="Juan Perez" value={formData.owner_full_name} onChange={(e) => setFormData({ ...formData, owner_full_name: e.target.value })} className="bg-black/40 border-white/10 text-white h-11 rounded-xl focus:ring-amber-500/50" />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="admin_email" className="text-zinc-400 text-xs ml-1">Email de acceso</Label>
                                    <Input id="admin_email" type="email" required placeholder="acceso@tunegocio.com" value={formData.admin_email} onChange={(e) => setFormData({ ...formData, admin_email: e.target.value })} className="bg-black/40 border-white/10 text-white h-11 rounded-xl focus:ring-amber-500/50" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="admin_password" className="text-zinc-400 text-xs ml-1">Contraseña (min. 6)</Label>
                                    <Input id="admin_password" type="password" required minLength={6} placeholder="********" value={formData.admin_password} onChange={(e) => setFormData({ ...formData, admin_password: e.target.value })} className="bg-black/40 border-white/10 text-white h-11 rounded-xl focus:ring-amber-500/50" />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="address" className="text-zinc-400 text-xs ml-1">Dirección (opcional)</Label>
                                <Input id="address" placeholder="Calle 123, Ciudad" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} className="bg-black/40 border-white/10 text-white h-11 rounded-xl focus:ring-amber-500/50" />
                            </div>

                            {formData.service_tier === 'premium' && subscriptionPlan ? (
                                <div className="space-y-3 rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">Premium seleccionado</p>
                                        <p className="mt-2 text-base font-bold text-white">{subscriptionPlan.name}</p>
                                        {subscriptionPlan.description && (
                                            <p className="mt-1 text-sm text-zinc-300">{subscriptionPlan.description}</p>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Prueba gratuita</p>
                                            <p className="mt-1 text-sm font-semibold text-white">{subscriptionPlan.trial_days} días</p>
                                        </div>
                                        <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                                            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Cobro mensual</p>
                                            <p className="mt-1 text-sm font-semibold text-white">{formatMoneyFromCents(subscriptionPlan.amount_cents, subscriptionPlan.currency)}</p>
                                        </div>
                                    </div>
                                    <p className="text-xs text-amber-100">
                                        No pedimos la tarjeta en este formulario. Primero se crea la cuenta, después verificas el correo y recién dentro del panel activas la prueba gratis.
                                    </p>
                                </div>
                            ) : null}

                            {error && (
                                <div className="space-y-3 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-500">
                                    <p>{error}</p>
                                    {errorSuggestedSlug && (
                                        <Button type="button" variant="outline" onClick={() => applySuggestedSlug(errorSuggestedSlug)} className="h-9 border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20 hover:text-red-200">
                                            Usar sugerencia: {errorSuggestedSlug}
                                        </Button>
                                    )}
                                </div>
                            )}

                            {registrationRequiresBillingLater && (
                                <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4 text-xs text-blue-200">
                                    Elegiste el servicio premium. Después del registro, te pediremos una tarjeta al entrar al panel para iniciar la prueba gratuita y habilitar el negocio.
                                </div>
                            )}

                            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                                <Button type="button" variant="outline" onClick={() => { setCurrentStep(1); setError(''); }} className="h-12 border-white/10 bg-white/5 text-white hover:bg-white/10 sm:flex-1">
                                    Volver
                                </Button>
                                <Button type="submit" disabled={loading} className="h-12 w-full rounded-xl bg-white font-bold text-black shadow-lg shadow-white/5 transition-all hover:bg-zinc-200 active:scale-[0.98] sm:flex-[1.4]">
                                    {loading ? 'Creando cuenta...' : 'Crear mi catálogo'}
                                </Button>
                            </div>
                        </form>
                    )}
                </div>
            </main>
        </div>
    );
}

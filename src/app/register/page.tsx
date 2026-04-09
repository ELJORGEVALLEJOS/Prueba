'use client';

import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { registerMerchant } from '@/lib/api';
import { BrandMark } from '@/components/brand-mark';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type RegisteredMerchant = {
    name: string;
    slug: string;
    share_link: string;
    verification_required?: boolean;
    email_sent?: boolean;
    preview_url?: string;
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

export default function RegisterPage() {
    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        whatsapp_phone: '',
        address: '',
        owner_full_name: '',
        admin_email: '',
        admin_password: '',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [slugWasEdited, setSlugWasEdited] = useState(false);
    const [errorSuggestedSlug, setErrorSuggestedSlug] = useState('');
    const [registeredMerchant, setRegisteredMerchant] = useState<RegisteredMerchant | null>(null);

    const slugSuggestions = buildSlugSuggestions(formData.name);
    const suggestedSlug = slugSuggestions[0] || '';

    const validateRegistrationForm = () => {
        if (!formData.name.trim()) return 'Ingresa el nombre del negocio.';
        if (!formData.slug.trim()) return 'Ingresa el enlace público del catálogo.';
        if (!formData.whatsapp_phone.trim()) return 'Ingresa el WhatsApp del negocio.';
        if (!formData.owner_full_name.trim()) return 'Ingresa el nombre del responsable.';
        if (!formData.admin_email.trim()) return 'Ingresa el email de acceso.';
        if (!formData.admin_password.trim() || formData.admin_password.length < 6) {
            return 'La contraseña debe tener al menos 6 caracteres.';
        }
        return '';
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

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
            });
            setRegisteredMerchant(result as RegisteredMerchant);
            setSuccess(true);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Ocurrió un error durante el registro';
            setError(message);
            setErrorSuggestedSlug(message.match(/\"([^\"]+)\"/)?.[1] || '');
        } finally {
            setLoading(false);
        }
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
                        <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Tu link público:</p>
                        <p className="break-all font-mono text-sm text-amber-500">{registeredMerchant.share_link}</p>
                    </div>

                    {registeredMerchant.verification_required ? (
                        <div className="space-y-2 rounded-xl border border-blue-500/20 bg-blue-500/10 p-4">
                            {(() => {
                                const hasPreviewUrl = Boolean(registeredMerchant.preview_url);
                                const verificationMessage = registeredMerchant.email_sent
                                    ? 'Revisa tu correo y verifica tu cuenta. Cuando entres al panel podrás empezar a configurar tu catálogo.'
                                    : hasPreviewUrl
                                      ? 'No se pudo enviar el correo automático. Usa este enlace para verificar tu cuenta.'
                                      : 'No se pudo enviar el correo de verificación. Reenviarlo desde login o contacta soporte.';

                                return <p className="text-xs font-medium text-blue-400">{verificationMessage}</p>;
                            })()}
                            {registeredMerchant.preview_url && (
                                <div className="space-y-2">
                                    <a
                                        href={registeredMerchant.preview_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center rounded-lg border border-blue-400/40 bg-blue-400/10 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-400/20"
                                    >
                                        Abrir enlace de verificación
                                    </a>
                                    <p className="break-all text-[11px] text-blue-300">{registeredMerchant.preview_url}</p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                            <p className="text-xs font-medium text-emerald-400">
                                Tu cuenta quedó activa. Ya puedes entrar al panel y empezar a cargar tu catálogo.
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
            <main className="flex w-full max-w-md flex-col space-y-6 py-6 sm:space-y-8 sm:py-10">
                <Link href="/" className="inline-flex w-fit items-center text-zinc-500 transition-colors hover:text-zinc-300">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver
                </Link>

                <div className="w-full rounded-3xl border border-white/10 bg-zinc-900/50 p-5 shadow-2xl backdrop-blur-sm sm:p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <BrandMark size={48} className="h-12 w-12" />
                        <div>
                            <h1 className="text-xl font-bold text-white">Registrar negocio</h1>
                            <p className="text-xs text-zinc-500 text-balance">
                                Crea tu cuenta y entra al panel para empezar a configurar tu catálogo.
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="name" className="ml-1 text-xs text-zinc-400">Nombre del negocio</Label>
                            <Input id="name" required placeholder="Mi negocio" value={formData.name} onChange={(e) => handleNameChange(e.target.value)} className="h-11 rounded-xl border-white/10 bg-black/40 text-white focus:ring-amber-500/50" />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="slug" className="ml-1 text-xs text-zinc-400">Enlace público de tu catálogo</Label>
                                <Input id="slug" required placeholder="se genera automáticamente" value={formData.slug} onChange={(e) => handleSlugChange(e.target.value)} className="h-11 rounded-xl border-white/10 bg-black/40 text-white focus:ring-amber-500/50" />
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
                                <Label htmlFor="whatsapp" className="ml-1 text-xs text-zinc-400">WhatsApp del negocio</Label>
                                <Input id="whatsapp" required placeholder="+54911..." value={formData.whatsapp_phone} onChange={(e) => setFormData({ ...formData, whatsapp_phone: e.target.value })} className="h-11 rounded-xl border-white/10 bg-black/40 text-white focus:ring-amber-500/50" />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="owner_full_name" className="ml-1 text-xs text-zinc-400">Nombre del responsable</Label>
                            <Input id="owner_full_name" required placeholder="Juan Perez" value={formData.owner_full_name} onChange={(e) => setFormData({ ...formData, owner_full_name: e.target.value })} className="h-11 rounded-xl border-white/10 bg-black/40 text-white focus:ring-amber-500/50" />
                        </div>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="admin_email" className="ml-1 text-xs text-zinc-400">Email de acceso</Label>
                                <Input id="admin_email" type="email" required placeholder="acceso@tunegocio.com" value={formData.admin_email} onChange={(e) => setFormData({ ...formData, admin_email: e.target.value })} className="h-11 rounded-xl border-white/10 bg-black/40 text-white focus:ring-amber-500/50" />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="admin_password" className="ml-1 text-xs text-zinc-400">Contraseña (min. 6)</Label>
                                <Input id="admin_password" type="password" required minLength={6} placeholder="********" value={formData.admin_password} onChange={(e) => setFormData({ ...formData, admin_password: e.target.value })} className="h-11 rounded-xl border-white/10 bg-black/40 text-white focus:ring-amber-500/50" />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="address" className="ml-1 text-xs text-zinc-400">Dirección (opcional)</Label>
                            <Input id="address" placeholder="Calle 123, Ciudad" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} className="h-11 rounded-xl border-white/10 bg-black/40 text-white focus:ring-amber-500/50" />
                        </div>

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

                        <div className="rounded-2xl border border-blue-500/20 bg-blue-500/10 p-4 text-xs text-blue-200">
                            El alta no pide tarjeta. Tu negocio entra primero al plan Básico y después, desde el panel, puedes pasarte a Premium cuando necesites más capacidad.
                        </div>

                        <Button type="submit" disabled={loading} className="mt-4 h-12 w-full rounded-xl bg-white font-bold text-black shadow-lg shadow-white/5 transition-all hover:bg-zinc-200 active:scale-[0.98]">
                            {loading ? 'Creando cuenta...' : 'Crear mi catálogo'}
                        </Button>
                    </form>
                </div>
            </main>
        </div>
    );
}

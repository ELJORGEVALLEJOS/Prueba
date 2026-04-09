'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/format';

const BASIC_CATALOG_LIMIT = 1;
const BASIC_PRODUCT_LIMIT = 5;

type BasicPlanUpgradeBannerProps = {
    premiumAmountCents?: number | null;
    reachedLimit?: boolean;
    currentProductCount?: number;
    className?: string;
};

export function BasicPlanUpgradeBanner({
    premiumAmountCents,
    reachedLimit = false,
    currentProductCount,
    className = '',
}: BasicPlanUpgradeBannerProps) {
    const premiumLabel =
        premiumAmountCents && premiumAmountCents > 0
            ? `${formatMoney(premiumAmountCents / 100)} al mes`
            : 'el monto vigente al mes';

    return (
        <section
            className={`rounded-2xl border ${
                reachedLimit
                    ? 'border-amber-200 bg-amber-50'
                    : 'border-blue-200 bg-blue-50'
            } p-4 sm:p-5 ${className}`.trim()}
        >
            <div className="space-y-2">
                <p
                    className={`text-xs font-bold uppercase tracking-[0.18em] ${
                        reachedLimit ? 'text-amber-700' : 'text-blue-700'
                    }`}
                >
                    Plan básico
                </p>
                <h3 className="text-lg font-bold text-gray-950">
                    {reachedLimit
                        ? 'Llegaste al límite del plan Básico'
                        : 'Estás usando el plan Básico'}
                </h3>
                <p className="text-sm font-medium text-gray-700">
                    {reachedLimit
                        ? `Excediste la cantidad permitida del plan Básico. Tu plan actual permite ${BASIC_CATALOG_LIMIT} catálogo y hasta ${BASIC_PRODUCT_LIMIT} productos. Si querés agregar más, pasate a Premium por ${premiumLabel}.`
                        : `Tu plan actual permite ${BASIC_CATALOG_LIMIT} catálogo y hasta ${BASIC_PRODUCT_LIMIT} productos. ${
                              typeof currentProductCount === 'number'
                                  ? `Hoy llevas ${currentProductCount}/${BASIC_PRODUCT_LIMIT} productos cargados. `
                                  : ''
                          }Cuando necesites más capacidad, pasate a Premium por ${premiumLabel}.`}
                </p>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <Button asChild className="h-11 rounded-xl bg-gray-950 text-white hover:bg-gray-800">
                    <Link href="/dashboard/billing">Pasar a Premium</Link>
                </Button>
                <Button asChild variant="outline" className="h-11 rounded-xl">
                    <Link href="/dashboard/billing">Ver beneficios</Link>
                </Button>
            </div>
        </section>
    );
}

import { useMemo } from 'react';

export function MoneyDisplay({ val,
    prefix = '',
    decimals = 0, // default round to whole numbers
}: {
    val: string | number | null | undefined;
    prefix?: string;
    decimals?: number;
}) {
    const value = useMemo((): string => {
        if (val == null || val === '') return `${prefix}0`;

        const num = Number(val);
        if (isNaN(num)) return `${prefix}0`;

        // Round number with given decimals
        const rounded = num.toFixed(decimals);

        const [intPart, decPart = ''] = rounded.split('.');

        const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

        return decPart ? `${prefix}${withThousands},${decPart}` : `${prefix}${withThousands}`;
    }, [val, prefix, decimals]);

    return <span>{value}</span>;
}

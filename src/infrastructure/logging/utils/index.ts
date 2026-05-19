

export function getFormattedTimestamp(): string {
    const now = new Date();
    try {
        const formatter = new Intl.DateTimeFormat('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
        });
        const parts = formatter.formatToParts(now);
        const getVal = (type: string) => parts.find(p => p.type === type)?.value || '';

        const year = getVal('year');
        const month = getVal('month');
        const day = getVal('day');
        const hour = getVal('hour');
        const minute = getVal('minute');
        const second = getVal('second');
        const dayPeriod = getVal('dayPeriod'); // AM or PM

        return `${year}-${month}-${day} ${hour}:${minute}:${second} ${dayPeriod}`;
    } catch (error) {
        // Fallback to local string in case Intl is not available
        return now.toLocaleString();
    }
}

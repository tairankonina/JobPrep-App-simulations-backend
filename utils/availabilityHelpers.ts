
export function timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
}

export function minutesToTime(minutes: number): string {
    const h = Math.floor(minutes / 60).toString().padStart(2, '0');
    const m = (minutes % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
}
export function getDateKey(date: string | Date): string {
    const dateString = (typeof date === 'string') ? date : date.toISOString();
    return new Date(dateString).toISOString().split('T')[0];
}

export function splitRangeBySimulation(range: string, simulation: { startTime: string, endTime: string }): string[] {
    const [start, end] = range.split(' - ').map(timeToMinutes);
    const simStart = timeToMinutes(simulation.startTime);
    const simEnd = timeToMinutes(simulation.endTime);
    const newRanges: string[] = [];

    if (simStart === start && simEnd === end) {
        return [];
    }
    if (simEnd <= start || simStart >= end)
        return [minutesToTime(start) + ' - ' + minutesToTime(end)];

    if ((simStart > start) && (simStart - 1) - (start) >= 30) {
        newRanges.push(`${minutesToTime(start)} - ${minutesToTime(simStart - 1)}`);
    }
    if ((simEnd < end) && (end - (simEnd + 1) >= 30)) {
        newRanges.push(`${minutesToTime(simEnd + 1)} - ${minutesToTime(end)}`);
    }
    return newRanges;
}

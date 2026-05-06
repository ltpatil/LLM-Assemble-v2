export function extractClaims(text: string): string[] {
    if (!text) return [];

    const sentences = tokenizeSentences(text);
    const questionStarters = ['what', 'why', 'how', 'when', 'where', 'who', 'is', 'are', 'do', 'can'];

    const claims = sentences.filter(sentence => {
        const words = sentence.trim().split(/\s+/);
        const lower = sentence.toLowerCase().trim();
        return (
            words.length > 4 &&
            sentence.trim().endsWith('.') &&
            !questionStarters.some(q => lower.startsWith(q))
        );
    });

    if (claims.length === 0 && sentences.length > 0) {
        return sentences
            .map(s => s.trim())
            .filter(s => s.split(/\s+/).length > 3);
    }

    return claims;
}

function tokenizeSentences(text: string): string[] {
    const abbreviations = new Set([
        'mr', 'mrs', 'dr', 'prof', 'sr', 'jr', 'vs', 'etc', 'approx',
        'inc', 'ltd', 'co', 'corp', 'dept', 'est', 'vol', 'fig',
        'e.g', 'i.e', 'st', 'ave', 'blvd',
    ]);

    const sentences: string[] = [];
    let current = '';

    const chars = text.split('');
    for (let i = 0; i < chars.length; i++) {
        current += chars[i];

        if (chars[i] === '.' || chars[i] === '!' || chars[i] === '?') {
            const nextChar = chars[i + 1];
            const isEndOfText = i === chars.length - 1;
            const followedBySpace = nextChar === ' ' || nextChar === '\n' || nextChar === '\r';
            const followedByUpper = nextChar && /[A-Z]/.test(nextChar);

            if (isEndOfText || followedBySpace || followedByUpper) {
                // Check for abbreviations
                const lastWord = current.trim().split(/\s+/).pop()?.replace(/\.$/, '').toLowerCase() || '';
                if (abbreviations.has(lastWord) && chars[i] === '.') {
                    continue;
                }

                if (chars[i] === '.' && /\d/.test(chars[i - 1] || '') && /\d/.test(nextChar || '')) {
                    continue;
                }

                const trimmed = current.trim();
                if (trimmed.length > 0) {
                    sentences.push(trimmed);
                }
                current = '';
            }
        }
    }

    const remaining = current.trim();
    if (remaining.length > 0) {
        sentences.push(remaining);
    }

    return sentences;
}

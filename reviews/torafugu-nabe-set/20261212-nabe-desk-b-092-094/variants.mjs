export function variant(version) {
    return {
        scale: false,
        contact: true,
        motionGuard: false,
        grainReturn: version === 'v092' || version === 'v094',
        earlyButton: version === 'v093' || version === 'v094'
    };
}

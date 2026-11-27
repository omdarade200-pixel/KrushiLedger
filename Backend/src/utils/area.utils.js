const SQ_METERS_PER_UNIT = {
    acre: 4046.8564224,
    hectare: 10000,
    guntha: 101.17141056
};

// Convert any supported area unit into square metres
function convertToSquareMeters(area, unit) {
    const conversionFactor = SQ_METERS_PER_UNIT[unit];

    if (!conversionFactor) {
        throw new Error("Unsupported area unit.");
    }

    return Number(area) * conversionFactor;
}

// Compare two areas even if their units are different
function isAreaWithinLimit(usedArea, usedUnit, totalArea, totalUnit) {
    const usedInSquareMeters =
        convertToSquareMeters(usedArea, usedUnit);

    const totalInSquareMeters =
        convertToSquareMeters(totalArea, totalUnit);

    return usedInSquareMeters <= totalInSquareMeters + 0.000001;
}

module.exports = {
    convertToSquareMeters,
    isAreaWithinLimit
};
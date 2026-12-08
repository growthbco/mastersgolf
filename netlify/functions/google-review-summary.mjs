const unavailable = (status) => new Response(null, {
  status,
  headers: { 'Cache-Control': 'no-store' },
});

export default async function () {
  const apiKey = Netlify.env.get('GOOGLE_PLACES_API_KEY');
  const placeId = Netlify.env.get('GOOGLE_REVIEWS_PLACE_ID');
  if (!apiKey || !placeId) return unavailable(503);

  try {
    const response = await fetch(
      'https://places.googleapis.com/v1/places/' + encodeURIComponent(placeId),
      {
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'rating,userRatingCount,attributions',
        },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!response.ok) return unavailable(502);

    const { rating, userRatingCount, attributions } = await response.json();
    if (!Number.isFinite(rating) || rating < 1 || rating > 5 ||
        !Number.isSafeInteger(userRatingCount) || userRatingCount < 1 ||
        attributions?.length) return unavailable(502);

    return Response.json({ rating, count: userRatingCount }, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch {
    return unavailable(502);
  }
}

export const config = { method: 'GET' };

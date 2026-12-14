import promBundle from 'express-prom-bundle';

export default function createMetricsMiddleware() {
	return promBundle({
		buckets: [0.003, 0.03, 0.1, 0.3, 0.5, 1, 1.5, 2, 3, 5, 10],
		includeMethod: true,
		includeStatusCode: true,
		includeUp: true,
		promClient: {
			collectDefaultMetrics: {}
		}
	});
}

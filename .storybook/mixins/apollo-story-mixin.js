export default ({
	queryResult = {},
	mutationResult = {},
	fragmentResult = null,
	loading = false,
	// Named operations that should stay pending while everything else resolves.
	// Lets a story show e.g. a loaded parent with still-loading child queries.
	loadingQueries = [],
	// Results by operation name; other operations get queryResult
	queryResults = {},
} = {}) => {
	// Add to basket button expects basketAddInterstitial
	const queryData = { ...queryResult.data, data: { ...queryResult.data, basketAddInterstitial: {} } };

	const operationName = query => query?.definitions?.[0]?.name?.value;
	const isQueryLoading = query => loading || loadingQueries.includes(operationName(query));
	const resultFor = query => (operationName(query) in queryResults
		? { data: queryResults[operationName(query)] }
		: queryData);

	return {
		provide: {
			apollo: {
				mutate() {
					return loading ? new Promise(() => { }) : Promise.resolve(mutationResult);
				},
				readQuery({ query } = {}) {
					return operationName(query) in queryResults ? queryResults[operationName(query)] : queryData;
				},
				watchQuery({ query } = {}) {
					return {
						// Handle both Apollo Observable subscribe signatures:
						//   subscribe({ next, error, complete })  — observer object
						//   subscribe(nextFn, errorFn, completeFn) — positional
						// kv-shop's `watchShopQuery` wraps the observable and re-calls
						// subscribe positionally, so the mock must accept both forms.
						subscribe: (...args) => {
							const next = typeof args[0] === 'function' ? args[0] : args[0]?.next;
							let subscribed = true;
							if (typeof next === 'function' && !isQueryLoading(query)) {
								// Deliver the result in a microtask, unless unsubscribed first
								Promise.resolve().then(() => {
									if (subscribed) {
										next(resultFor(query));
									}
								});
							}
							return {
								unsubscribe: () => {
									subscribed = false;
								},
							};
						},
						setVariables() {},
					};
				},
				query({ query } = {}) {
					return isQueryLoading(query) ? new Promise(() => { }) : Promise.resolve(resultFor(query));
				},
				readFragment() {
					return fragmentResult;
				},
			},
		}
	};
};

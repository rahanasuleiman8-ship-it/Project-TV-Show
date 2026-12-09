const SHOWS_URL = "https://api.tvmaze.com/shows";
const requests = new Map();

function fetchJson(url) {
	if (!requests.has(url)) {
		requests.set(
			url,
			fetch(url).then((response) => {
				if (!response.ok) {
					throw new Error(`HTTP error ${response.status}`);
				}
				return response.json();
			}),
		);
	}
	return requests.get(url);
}

function renderStatusMessage(rootElem, message, isError = false) {
	rootElem.replaceChildren();

	const status = document.createElement("p");
	status.className = isError
		? "status-message error-message"
		: "status-message loading-message";
	status.setAttribute("role", isError ? "alert" : "status");
	status.textContent = message;

	rootElem.append(status);
}

function formatEpisodeCode(season, episodeNumber) {
	const paddedSeason = String(season).padStart(2, "0");
	const paddedEpisode = String(episodeNumber).padStart(2, "0");
	return `S${paddedSeason}E${paddedEpisode}`;
}

function getPlainSummary(summaryHtml) {
	if (!summaryHtml) {
		return "No summary available.";
	}
	const container = document.createElement("div");
	container.innerHTML = summaryHtml;
	return (container.textContent || "").trim() || "No summary available.";
}

function matchesEpisodeSearch(name, summary, searchTerm) {
	const search = searchTerm.trim().toLowerCase();
	if (!search) return true;
	return (
		name.toLowerCase().includes(search) ||
		summary.toLowerCase().includes(search)
	);
}

function matchesShowSearch(showItem, searchTerm) {
	const search = searchTerm.trim().toLowerCase();
	if (!search) return true;
	return (
		showItem.name.toLowerCase().includes(search) ||
		showItem.genresText.toLowerCase().includes(search) ||
		showItem.summary.toLowerCase().includes(search)
	);
}

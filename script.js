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

function createShowCard(show, plainSummary, onSelectShow) {
	const card = document.createElement("article");
	card.className = "show-card";

	const titleButton = document.createElement("button");
	titleButton.type = "button";
	titleButton.className = "show-title-button";
	titleButton.textContent = show.name;
	titleButton.addEventListener("click", () => onSelectShow(show));

	const heading = document.createElement("h2");
	heading.className = "show-title";
	heading.append(titleButton);

	card.append(heading);

	if (show.image && show.image.medium) {
		const img = document.createElement("img");
		img.src = show.image.medium;
		img.alt = `${show.name} poster`;
		card.append(img);
	}

	const summary = document.createElement("p");
	summary.className = "show-summary";
	summary.textContent = plainSummary;

	const metaList = document.createElement("dl");
	metaList.className = "show-meta";

	const genresValue =
		Array.isArray(show.genres) && show.genres.length > 0
			? show.genres.join(", ")
			: "None listed";
	const ratingValue =
		show.rating && show.rating.average != null
			? String(show.rating.average)
			: "N/A";
	const runtimeValue = show.runtime != null ? `${show.runtime} mins` : "N/A";
	const statusValue = show.status || "Unknown";

	const details = [
		["Genres", genresValue],
		["Status", statusValue],
		["Rating", ratingValue],
		["Runtime", runtimeValue],
	];

	for (const [labelText, valueText] of details) {
		const dt = document.createElement("dt");
		dt.textContent = labelText;
		const dd = document.createElement("dd");
		dd.textContent = valueText;
		metaList.append(dt, dd);
	}

	card.append(summary, metaList);
	return card;
}

function createEpisodeCard(episode) {
	const card = document.createElement("article");
	card.className = "episode-card";

	const code = formatEpisodeCode(episode.season, episode.number);

	const heading = document.createElement("h2");
	heading.textContent = `${episode.name} - ${code}`;

	const meta = document.createElement("p");
	meta.className = "episode-meta";
	meta.textContent = `Season ${episode.season}, Episode ${episode.number} (${code})`;

	const summary = document.createElement("p");
	summary.className = "episode-summary";
	summary.textContent = getPlainSummary(episode.summary);

	card.append(heading, meta);

	if (episode.image && episode.image.medium) {
		const img = document.createElement("img");
		img.src = episode.image.medium;
		img.alt = `${episode.name} (${code})`;
		card.append(img);
	}

	card.append(summary);
	return card;
}

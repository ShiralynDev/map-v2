import NonPlayableStations from "@/components/NonPlayableStations";
import RemoteStations from "@/components/RemoteStations";
import { TrainsList } from "@/components/TrainsList";
import { Tooltip as MantineTooltip, type TooltipProps } from "@mantine/core";
import { useFullscreen, useLocalStorage } from "@mantine/hooks";
import type { Station, Train } from "@simrail/types";
import type { LayersControlEvent, Map as LeafletMap } from "leaflet";
import "leaflet-defaulticon-compatibility";
import "leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css";
import "leaflet/dist/leaflet.css";
import { useRouter } from "next/router";
import { useCallback, useEffect, useState } from "react";
import { FaDiscord, FaGithub } from "react-icons/fa";
import {
	MdFullscreen,
	MdFullscreenExit,
	MdOutlineTraffic,
	MdRoute,
	MdSatellite,
	MdSatelliteAlt,
	MdSpeakerNotes,
	MdSpeakerNotesOff,
	MdTraffic,
	MdZoomIn,
	MdZoomOut,
} from "react-icons/md";
import { TbRoute, TbRouteOff } from "react-icons/tb";
import {
	LayerGroup,
	LayersControl,
	MapContainer,
	TileLayer,
} from "react-leaflet";
import MapControl from "./MapControl";
import { useSelectedTrain } from "../contexts/SelectedTrainContext";
import style from "../styles/BottomLeftControls.module.css";
import styles from "../styles/Home.module.css";
import { StationMarker } from "./Markers/StationMarker";
import SelectedTrainPopup from "./SelectedTrainPopup";
import { MainlineSignals, OtherSignals } from "./Signals";
import SneakpeekMarkers from "./Sneakpeeks";
import SpotlightSearch from "./SpotlightSearch";
import TrainRoute from "./TrainRoute"

type MapProps = {
	serverId: string | string[];
};

const LeaftletMap = ({ serverId }: MapProps) => {
	const [map, setMap] = useState<LeafletMap | null>(null);

	const router = useRouter();

	const { trainId } = router.query;

	const [trains, setTrains] = useState<Train[] | null>(null);

	const [renderPopup, setRenderPopup] = useLocalStorage({
		key: "renderPopup",
		defaultValue: true,
	});

	const [showSignalInfo, setShowSignalInfo] = useLocalStorage({
		key: "showSignalInfo",
		defaultValue: true,
	});

	const [isSatellite, setIsSatellite] = useLocalStorage({
		key: "isSatellite",
		defaultValue: false,
	});

	const [showTrainRoute, setShowTrainRoute] = useLocalStorage({
		key: "showTrainRoute",
		defaultValue: false,
	});


	const { toggle: toggleFullscreen, fullscreen } = useFullscreen();
	const FullscreenIcon = fullscreen ? MdFullscreenExit : MdFullscreen;

	const ShowSignalStatusIcon =
		showSignalInfo === true ? MdTraffic : MdOutlineTraffic;
	const RenderPopupIcon =
		renderPopup === true ? MdSpeakerNotes : MdSpeakerNotesOff;
	const SatelliteIcon = isSatellite === true ? MdSatellite : MdSatelliteAlt;
	const TrainRouteIcon = showTrainRoute === true ? TbRoute : TbRouteOff

	const { selectedTrain, setSelectedTrain } = useSelectedTrain();
	const [stations, setStations] = useState<Station[] | null>(null);

	const getTrains = useCallback(() => {
		fetch(`https://panel.simrail.eu:8084/trains-open?serverCode=${serverId}`)
			.then((res) => res.json())
			.then((fetchedTrains) => {
				setTrains(fetchedTrains.data);
			});
	}, [serverId]);

	const getStations = useCallback(() => {
		fetch(`https://panel.simrail.eu:8084/stations-open?serverCode=${serverId}`)
			.then((res) => res.json())
			.then((stations) => {
				const stationsData: Station[] = stations.data;

				// @ts-ignore
				setStations(stationsData);
			});
	}, [serverId]);

	useEffect(() => {
		if (selectedTrain && map && trains) {
			// @ts-ignore
			setSelectedTrain(
				trains.find((train) => train.id === selectedTrain.id) ?? null,
			);
			// @ts-ignore
			map.setView(
				[
					selectedTrain?.TrainData.Latititute,
					selectedTrain?.TrainData.Longitute,
				],
				undefined,
				{ animate: true, duration: 5, easeLinearity: 0.5 },
			);
		}
	}, [trains, selectedTrain, map, setSelectedTrain]);

	useEffect(() => {
		if (trainId) {
			const trainsParam = trains?.filter(
				(train) => train.TrainNoLocal === trainId,
			);
			if (trainsParam?.[0]) {
				setSelectedTrain(trainsParam[0]);
				map?.setZoom(13);
			}
		}
	}, [trains, map, trainId, setSelectedTrain]);

	useEffect(() => {
		getTrains();
		getStations();

		const interval1 = setInterval(() => {
			getTrains();
		}, 5000);

		const interval2 = setInterval(() => {
			getStations();
		}, 10000);

		return () => {
			clearInterval(interval1);
			clearInterval(interval2);
		};
	}, [getTrains, getStations]);

	useEffect(() => {
		if (!map) return;

		map.on("overlayadd", (event: LayersControlEvent) => {
			localStorage.setItem(`layer-${event.name.toLowerCase()}`, "true");
		});

		map.on("overlayremove", (event: LayersControlEvent) => {
			localStorage.setItem(`layer-${event.name.toLowerCase()}`, "false");
		});
	}, [map]);

	if (!trains || !stations)
		return (
			<main className={styles.main}>
				<h1>Loading</h1>
				{!trains && <span>Loading trains...</span>}
				<br /> <br />
				{!stations && <span>Loading stations...</span>}
			</main>
		);

	const Tooltip = ({ label, children }: TooltipProps) => (
		<MantineTooltip label={label} position="right" zIndex={99999}>
			{children}
		</MantineTooltip>
	);

	return (
		<>
			<SelectedTrainPopup />
			<MapContainer
				center={[51.21140076948288, 19.800330357549555]}
				zoom={8}
				ref={setMap}
				scrollWheelZoom={true}
				zoomControl={false}
				style={{ height: "100vh", width: "100vw" }}
			>
				<MapControl position="bottomleft">
					<div 
						className={style.container}
						onClick={(e) => { e.stopPropagation(); }}
						onDoubleClick={(e) => { e.stopPropagation(); }}
						onMouseDown={(e) => { e.stopPropagation(); }}
					>
						<Tooltip label="Our GitHub" position="right">
							<a
								href="https://github.com/ShiralynDev/map-v2"
								rel="noreferrer"
								target="_blank"
								className={style.icon}
							>
								<FaGithub color="white" size={32} />
							</a>
						</Tooltip>

						{map && (
							<>
								<Tooltip label="Zoom in" position="right">
									<button type="button" className={style.icon}>
										<MdZoomIn onClick={() => map.zoomIn()} size={24} />
									</button>
								</Tooltip>
								<Tooltip label="Zoom out" position="right">
									<button type="button" className={style.icon}>
										<MdZoomOut onClick={() => map.zoomOut()} size={24} />
									</button>
								</Tooltip>
							</>
						)}
						<Tooltip
							label={`${renderPopup ? "Hide" : "Show"} train pop-up`}
							position="right"
						>
							<button type="button" className={style.icon}>
								<RenderPopupIcon
									onClick={() => setRenderPopup((prevState) => !prevState)}
									size={24}
								/>
							</button>
						</Tooltip>
						<Tooltip
							label={`${showSignalInfo ? "Hide" : "Show"} more signal info`}
							position="right"
						>
							<button type="button" className={style.icon}>
								<ShowSignalStatusIcon
									onClick={() => setShowSignalInfo((prevState) => !prevState)}
									size={24}
								/>
							</button>
						</Tooltip>

						<Tooltip
							label={
								isSatellite ? "Switch to OSM view" : "Switch to satellite view"
							}
							position="right"
						>
							<button type="button" className={style.icon}>
								<SatelliteIcon
									onClick={() => setIsSatellite((prev) => !prev)}
									size={24}
								/>
							</button>
						</Tooltip>

						<Tooltip
							label={`${showTrainRoute ? "Hide" : "Show"} train route`}
							position="right"
						>
							<button type="button" className={style.icon}>
								<TrainRouteIcon
									onClick={() => setShowTrainRoute((prev) => !prev)}
									size={24}
								/>
							</button>
						</Tooltip>

						<Tooltip
							label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
							position="right"
						>
							<button type="button" className={style.icon}>
								<FullscreenIcon onClick={() => toggleFullscreen()} size={24} />
							</button>
						</Tooltip>
					</div>
				</MapControl>

				{isSatellite ? (
					<>
						<TileLayer
							attribution='Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGS, and the GIS User Community | &copy; <a href="http://www.openrailwaymap.org/">OpenRailwayMap</a> | <a href="https://discord.gg/d65Q8gWM5W">Created by SimRail France 🇫🇷 Community</a>'
							url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
						/>
						<TileLayer
							url="https://{s}.tiles.openrailwaymap.org/standard/{z}/{x}/{y}.png"
							opacity={0.6}
							attribution='&copy; <a href="http://www.openrailwaymap.org/">OpenRailwayMap</a>'
						/>
					</>
				) : (
					<TileLayer
						className={styles.test}
						attribution='&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a> | &copy; <a href="http://www.openrailwaymap.org/">OpenRailwayMap</a> | <a href="https://discord.gg/d65Q8gWM5W">Created by SimRail France 🇫🇷 Community</a>'
						url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
					/>
				)}

				{showTrainRoute && selectedTrain && (
					<TrainRoute train={selectedTrain} serverCode={serverId} />
				)}

				<LayersControl position="bottomright" collapsed={true}>
					<LayersControl.Overlay
						checked={
							localStorage.getItem("layer-player trains") === null ||
							localStorage.getItem("layer-player trains") === "true"
						}
						name="Player driven trains"
					>
						<LayerGroup>
							{
								(() => {
									const playerTrains = trains.filter((train) => train.Type === "user");
									return <TrainsList trains={playerTrains} />;
								})()
							}
						</LayerGroup>
					</LayersControl.Overlay>

					<LayersControl.Overlay
						checked={
							localStorage.getItem("layer-bot trains") === null ||
							localStorage.getItem("layer-bot trains") === "true"
						}
						name="Bot driven trains"
					>
						<LayerGroup>
							{
								(() => {
									const botTrains = trains.filter((train) => train.Type !== "user");
									return <TrainsList trains={botTrains} />;
								})()
							}
						</LayerGroup>
					</LayersControl.Overlay>

					<LayersControl.Overlay
						checked={
							localStorage.getItem("layer-player dispatch stations") === null ||
							localStorage.getItem("layer-player dispatch stations") === "true"
						}
						name="Player dispatch stations"
					>
						<LayerGroup>
							{stations
								.filter((s) => {
									const d = s.DispatchedBy?.[0];
									const hasSteam = d?.SteamId && d.SteamId !== "null";
									const hasXbox = (d as any)?.XboxId && (d as any).XboxId !== "null";
									return !!(hasSteam || hasXbox);
								})
								.map((station) => (
									<StationMarker key={station.Name} station={station} />
								))}
						</LayerGroup>
					</LayersControl.Overlay>

					<LayersControl.Overlay
						checked={
							localStorage.getItem("layer-bot dispatch stations") === null ||
							localStorage.getItem("layer-bot dispatch stations") === "true"
						}
						name="Bot dispatch stations"
					>
						<LayerGroup>
							{stations
								.filter((s) => {
									const d = s.DispatchedBy?.[0];
									const hasSteam = d?.SteamId && d.SteamId !== "null";
									const hasXbox = (d as any)?.XboxId && (d as any).XboxId !== "null";
									return !(hasSteam || hasXbox);
								})
								.map((station) => (
									<StationMarker key={station.Name} station={station} />
								))}
						</LayerGroup>
					</LayersControl.Overlay>

					<LayersControl.Overlay
						checked={
							localStorage.getItem("layer-unplayable dispatch stations") ===
								null ||
							localStorage.getItem("layer-unplayable dispatch stations") ===
								"true"
						}
						name="Unplayable dispatch stations"
					>
						<LayerGroup>
							<NonPlayableStations />
						</LayerGroup>
					</LayersControl.Overlay>

					<LayersControl.Overlay
						checked={localStorage.getItem("layer-Signalling") === "true"}
						name="Signalling (Not 100% accurate)"
					>
						<LayerGroup>
							<TileLayer
								url="https://{s}.tiles.openrailwaymap.org/signals/{z}/{x}/{y}.png"
								// Looks a bit wired in dark mode due to .css putting everything in a greyscale but it is still possible to differ the signalling systems.
							/>
						</LayerGroup>
					</LayersControl.Overlay>

					<LayersControl.Overlay
						checked={localStorage.getItem("layer-Speed") === "true"}
						name="Track Speed (Not 100% accurate)"
					>
						<LayerGroup>
							<TileLayer
								url="https://{s}.tiles.openrailwaymap.org/maxspeed/{z}/{x}/{y}.png"
								// Looks a bit wired in dark mode due to .css putting everything in a greyscale but it is still possible to differ the signalling systems.
							/>
						</LayerGroup>
					</LayersControl.Overlay>

					<LayersControl.Overlay
						checked={localStorage.getItem("layer-Signalling") === "true"}
						name="Sneakpeeks"
					>
						<LayerGroup>
							<SneakpeekMarkers />
						</LayerGroup>
					</LayersControl.Overlay>
				</LayersControl>

				{(() => {
					const playerVisible =
						localStorage.getItem("layer-player dispatch stations") === null ||
						localStorage.getItem("layer-player dispatch stations") === "true";
					const botVisible =
						localStorage.getItem("layer-bot dispatch stations") === null ||
						localStorage.getItem("layer-bot dispatch stations") === "true";

					if (!playerVisible && !botVisible) return null;

					const visible = new Set<string>();
					stations.forEach((s) => {
						const d = s.DispatchedBy?.[0];
						const hasSteam = d?.SteamId && d.SteamId !== "null";
						const hasXbox = (d as any)?.XboxId && (d as any).XboxId !== "null";

						if (playerVisible && (hasSteam || hasXbox)) visible.add(s.Name);
						if (botVisible && !(hasSteam || hasXbox)) visible.add(s.Name);
					});

					return <RemoteStations stations={stations} visibleMainStations={visible} />;
				})()}

				<SpotlightSearch stations={stations} trains={trains} />
			</MapContainer>
		</>
	);
};

export default LeaftletMap;

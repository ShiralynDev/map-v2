import { useEffect, useState } from "react";
import { Polyline } from "react-leaflet";
import type { Train } from "@simrail/types";
import RouteArrows from "./RouteArrows";

type TrainRouteProps = {
    train: Train;
    serverCode: string;
};

type JourneySearchResult = {
    id: string;
};

type GeoJSONFeature = {
    type: string;
    geometry: {
        type: "Point" | "LineString";
        coordinates: number[] | number[][];
    };
};

type JourneyRoute = {
    type: "FeatureCollection";
    features: GeoJSONFeature[];
};


const TrainRoute = ({ train, serverCode }: TrainRouteProps) => {
    const [coordinates, setCoordinates] = useState<[number, number][]>([]);

    useEffect(() => {
        const fetchJourney = async () => {
            try {
                const serverResponse = await fetch(`https://apis.simrail.tools/sit-servers/v3/by-code/${serverCode}`);
                if (!serverResponse.ok) {
                    console.log(`Failed to get server for ${serverCode}`) // we could avoid multiple fetches of serverID by getting it when entering x serverCode for a map
                    return;
                }
                const serverData = await serverResponse.json();

                const params = new URLSearchParams({
                    serverId: serverData.id,
                    number: train.TrainNoLocal,
                    limit: "5",  // should only be 1 but there might be multiple trains with same number out with timetables that despawn/respawn and a train is extremly delayed
                });
                const journeyResponse = await fetch(`https://apis.simrail.tools/sit-journeys/v3/search?${params}`,);
                if (!journeyResponse.ok) {
                    console.log(`Failed to get journey for ${train.TrainNoLocal}`)
                    return;
                }
                const journeyData = await journeyResponse.json();

                const journeys: JourneySearchResult[] = journeyData.items ?? [];
                if (journeys.length === 0) {
                    setCoordinates([]);
                    return;
                }
                const journey = journeys[0];

                console.log(journeys)

                const routeResponse = await fetch(`https://apis.simrail.tools/sit-journeys/v3/${journey.id}/route`);
                if (!routeResponse.ok) {
                    console.log(`Failed to get route for journey ${journey.id}, trainNo ${train.TrainNoLocal}`);
                    setCoordinates([]);
                    return;
                }
                const routeData: JourneyRoute = await routeResponse.json();

                const lineString = routeData.features.find(
                    (feature) => feature.geometry?.type === "LineString"
                );

                if (!lineString) {
                    console.warn("[TrainRoute] No LineString found");
                    setCoordinates([]);
                    return;
                }

                const routeCoordinates: [number, number][] =
                    (lineString.geometry.coordinates as number[][]).map(
                        ([lng, lat]) => [lat, lng]
                    );

                setCoordinates(routeCoordinates);


            } catch (error) {
                console.error(error);
                setCoordinates([]);
            }
        };

        fetchJourney();
    }, [train, serverCode]);

    if (coordinates.length < 2) return null;

    return (
        <>
            <Polyline
                positions={coordinates}
                interactive={false}
                pathOptions={{
                    color: "lime",
                    weight: 5,
                    opacity: 1,
                    interactive: false,
                }}
            />

            <RouteArrows positions={coordinates} />
        </>
    );
};

export default TrainRoute;
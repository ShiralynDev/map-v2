
import { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet-polylinedecorator";

type RouteArrowsProps = {
    positions: [number, number][];
};

const RouteArrows = ({ positions }: RouteArrowsProps) => {
    const map = useMap();

    useEffect(() => {
        if (positions.length < 2) return;

        const decorator = L.polylineDecorator(
            L.polyline(positions),
            {
                patterns: [
                    {
                        offset: "10%",
                        repeat: "100px",
                        symbol: L.Symbol.arrowHead({
                            pixelSize: 10,
                            polygon: false,
                            pathOptions: {
                                color: "white",
                                weight: 3,
                                opacity: 1,
                                interactive: false,
                            },
                        }),
                    },
                ],
            }
        );
        decorator.addTo(map);

        return () => {
            map.removeLayer(decorator);
        };
    }, [map, positions]);

    return null;
};

export default RouteArrows;

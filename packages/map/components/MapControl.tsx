import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";
import { useMap } from "react-leaflet";

type MapControlProps = {
  position: L.ControlPosition;
  children: React.ReactNode;
};

export default function MapControl({position, children,}: MapControlProps) {
  const map = useMap();
  const [container, setContainer] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = L.DomUtil.create("div", "leaflet-custom-control");
    const control = L.control({ position });
    control.onAdd = () => element;
    control.addTo(map);

    L.DomEvent.disableClickPropagation(element);
    L.DomEvent.disableScrollPropagation(element);
    setContainer(element);

    return () => {
      control.remove();
    };
  }, [map, position]);

  return container ? createPortal(children, container) : null;
}
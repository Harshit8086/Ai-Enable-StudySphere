"use client";

import React, { useEffect, useState } from "react";

export function PerspectiveGrid() {
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
        const handleMouseMove = (e: MouseEvent) => {
            setMousePos({
                x: e.clientX - window.innerWidth / 2,
                y: e.clientY - window.innerHeight / 2,
            });
        };
        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, []);

    if (!isClient) return null;

    return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden [perspective:1000px]">
            <div
                className="absolute inset-0 [transform-style:preserve-3d]"
                style={{
                    backgroundImage:
                        "linear-gradient(rgba(0,0,0,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.1) 1px, transparent 1px)",
                    backgroundSize: "80px 80px",
                    backgroundPosition: "center center",
                    transform: `rotateX(60deg) translateY(-100px) scale(3) translate(${mousePos.x * -0.05
                        }px, ${mousePos.y * -0.05}px)`,
                    transition: "transform 0.2s ease-out",
                }}
            />

            {/* Dark mode grid layer */}
            <div
                className="absolute inset-0 hidden dark:block [transform-style:preserve-3d]"
                style={{
                    backgroundImage:
                        "linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)",
                    backgroundSize: "80px 80px",
                    backgroundPosition: "center center",
                    transform: `rotateX(60deg) translateY(-100px) scale(3) translate(${mousePos.x * -0.05
                        }px, ${mousePos.y * -0.05}px)`,
                    transition: "transform 0.2s ease-out",
                }}
            />

            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-transparent" />
        </div>
    );
}

"use client";

import { useState } from "react";
import { MapPinned } from "lucide-react";
import { activities } from "../data/activities";
import ActivityMarker from "@/components/activities/ActivityMarker";

export default function ActivitiesSection() {
  const [selectedActivity, setSelectedActivity] = useState(activities[0]);

  const directionsUrl = selectedActivity
    ? `https://www.google.com/maps/dir/?api=1&destination=${selectedActivity.latitude},${selectedActivity.longitude}`
    : "#";

  return (
    <section className="overflow-hidden bg-ivory pt-0 pb-16 sm:pb-20">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-4 px-6 sm:px-12 lg:px-0">
          <p className="text-[13px] font-semibold tracking-[0.22em] text-wood">
            EXPLORE THE ESCAPE
          </p>

          <h2 className="mt-2 font-display text-3xl leading-tight text-forest sm:whitespace-nowrap sm:text-4xl lg:text-[42px]">
            The beauty beyond <span className="italic">your stay.</span>
          </h2>
        </div>

        {/* Map and destination details */}
        <div className="grid grid-cols-1 items-stretch gap-5 px-6 sm:px-12 lg:grid-cols-2 lg:gap-6 lg:px-0">
          {/* Interactive map */}
          <div className="relative flex h-[420px] items-center justify-center overflow-hidden rounded-sm sm:h-[460px] lg:h-[480px]">
            <div
              className="relative aspect-[4/3] w-full [--map-scale:2.4] sm:[--map-scale:1.8]"
              style={{
                transform: "scale(var(--map-scale))",
                transformOrigin: "45% 38%",
              }}
            >
              <img
                src="/images/activities/map.png"
                alt="Illustrated map of Chikmagalur"
                className="h-full w-full select-none object-fill"
                draggable="false"
              />

              {activities.map((activity) => (
                <ActivityMarker
                  key={activity.id}
                  activity={activity}
                  selected={selectedActivity?.id === activity.id}
                  onClick={setSelectedActivity}
                />
              ))}
            </div>
          </div>

          {/* Destination card */}
          <div className="relative flex h-auto min-h-[460px] flex-col overflow-hidden rounded-sm bg-white sm:h-[460px] lg:h-[480px]">
            {selectedActivity && (
              <>
                <div className="relative h-40 shrink-0 overflow-hidden bg-cream sm:h-[45%]">
                  <img
                    src={selectedActivity.image}
                    alt={selectedActivity.title}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="flex flex-1 flex-col p-5 sm:pb-16">
                  <h3 className="mt-0 font-display text-xl leading-tight text-forest sm:text-2xl">
                    {selectedActivity.title}
                  </h3>

                  <p className="mt-2.5 text-[14px] leading-5 text-coffee sm:mt-3 sm:text-[17px] sm:leading-6">
                    {selectedActivity.description}
                  </p>

                  <p className="mt-2.5 text-[14px] font-medium text-coffee-dark sm:mt-3 sm:text-[16px]">
                    {selectedActivity.price}
                  </p>

                  <div className="mt-4 flex justify-end sm:absolute sm:bottom-5 sm:right-5 sm:mt-0">
                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 text-[10px] font-semibold tracking-[0.16em] !text-white transition hover:bg-forest-light"
                    >
                      <MapPinned size={15} className="!text-white" />
                      GET DIRECTIONS
                    </a>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

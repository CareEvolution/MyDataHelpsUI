import MyDataHelps, { EventName } from '@careevolution/mydatahelps-js';
import { DependencyList, useEffect, useRef } from 'react';
import debounce from 'lodash/debounce';

export function useInitializeView(initialize: (events: EventName[]) => void, additionalEvents?: EventName[], dependencies?: DependencyList): void {
    const initialized = useRef<boolean>(false);
    const pendingEvents = useRef<Set<EventName>>(new Set());

    useEffect(() => {
        const debouncedInitialize = debounce(() => {
            const events = Array.from(pendingEvents.current);
            pendingEvents.current.clear();
            initialized.current = true;
            initialize(events);
        }, 500);

        if (!initialized.current) {
            debouncedInitialize();
        } else {
            pendingEvents.current.clear();
            initialize([]);
        }

        const eventNames: EventName[] = ['applicationDidBecomeVisible', ...(additionalEvents ?? [])];
        const eventListeners = eventNames.map(eventName => {
            const listener = () => {
                pendingEvents.current.add(eventName);
                debouncedInitialize();
            };
            MyDataHelps.on(eventName, listener);
            return { eventName, listener };
        });

        return () => {
            debouncedInitialize.cancel();
            eventListeners.forEach(({ eventName, listener }) => {
                MyDataHelps.off(eventName, listener);
            });
        };
    }, dependencies ?? []);
}
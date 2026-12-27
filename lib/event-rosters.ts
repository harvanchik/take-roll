type RosterSelection={rosterId:string;rosterIds?:string[]};
export const eventRosterIds=(event:RosterSelection)=>event.rosterIds??[event.rosterId];
export const participantRosterId=(event:RosterSelection,person:{sourceRosterId?:string})=>person.sourceRosterId??event.rosterId;

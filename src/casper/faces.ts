import { faceNames, gestureNames, stateGroups, type AvatarLibrary } from '@bible-strong/avatar-core'
import libraryJson from './casper-library.json'

/** Casper's own clips, states and drawn faces. Add new faces to casper-library.json. */
export const casperLibrary = libraryJson as unknown as AvatarLibrary

/** The nine faces every avatar of the lab has. */
export const builtInFaces: readonly string[] = faceNames

/** Faces drawn for Casper. They show up in every list as soon as they are in the library. */
export const customFaces: readonly string[] = (casperLibrary.faces ?? []).map(face => face.name)

export const allFaces: readonly string[] = [...builtInFaces, ...customFaces]

export const gestures = gestureNames

export const casperStateGroups = stateGroups

/** States whose body turns into a spinner (the face fades out while it shows). */
export const spinnerStates = new Set([
  'thinking',
  'searching',
  'waiting',
  ...(stateGroups.find(group => group.label === 'Spinners')?.states ?? []),
])

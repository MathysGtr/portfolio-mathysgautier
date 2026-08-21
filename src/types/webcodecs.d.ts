/**
 * Types WebCodecs / Media utilisés par le projet.
 *
 * `lib.dom.d.ts` (TypeScript 5.x) fournit déjà `VideoEncoder`, `VideoDecoder`,
 * `VideoFrame`, `EncodedVideoChunk` et `VideoEncoderConfig`. Ne sont déclarés
 * ici que les API **encore absentes** des libs standard et réellement employées
 * dans `src/lib/media-encode.ts` et `src/lib/article-image.ts` :
 *
 * - `ImageDecoder` (décodage GIF frame par frame)  // @experimental
 * - `MediaStreamTrackProcessor` (lecture des frames d'une piste)  // @experimental
 * - `HTMLMediaElement.captureStream()` (support partiel selon navigateur)
 *
 * Pour étendre : ajouter uniquement la propriété/méthode nouvellement utilisée
 * à l'interface concernée. Pour une évolution non rétro-compatible, préférer
 * `interface MonType extends ImageDecoderInit { ... }` plutôt que de modifier
 * la déclaration d'origine, afin de rester alignable sur les futures libs TS.
 */

export {};

declare global {
  /** Une frame décodée par `ImageDecoder` (sous-ensemble de `VideoFrame`). */
  interface ImageDecoderFrame {
    /** Largeur d'affichage en pixels. */
    readonly displayWidth: number;
    /** Hauteur d'affichage en pixels. */
    readonly displayHeight: number;
    /** Durée d'affichage de la frame, en microsecondes (absente sur images fixes). */
    readonly duration?: number | null;
    /** Libère la mémoire GPU/CPU associée. */
    close(): void;
  }

  /** Résultat d'un appel à `ImageDecoder.decode()`. */
  interface ImageDecodeResult {
    /** Frame décodée, utilisable directement dans `ctx.drawImage()`. */
    readonly image: ImageDecoderFrame & CanvasImageSource;
    /** `true` si l'image est complètement décodée. */
    readonly complete: boolean;
  }

  /** Piste d'image (une seule pour un GIF animé). */
  interface ImageTrack {
    /** Nombre total de frames de la piste. */
    readonly frameCount: number;
    /** Nombre de répétitions de l'animation (`Infinity` si boucle infinie). */
    readonly repetitionCount: number;
    /** `true` si la piste est animée. */
    readonly animated: boolean;
  }

  /** Liste des pistes exposée par `ImageDecoder.tracks`. */
  interface ImageTrackList {
    /** Résolue lorsque les pistes sont disponibles. */
    readonly ready: Promise<void>;
    /** Piste actuellement sélectionnée (undefined tant que `ready` n'a pas résolu). */
    readonly selectedTrack?: ImageTrack;
    /** Nombre de pistes détectées. */
    readonly length: number;
  }

  /** Options de construction d'un `ImageDecoder`. */
  interface ImageDecoderInit {
    /** Données binaires du fichier image. */
    data: ArrayBuffer | ArrayBufferView | ReadableStream<Uint8Array>;
    /** Type MIME du conteneur, ex. `"image/gif"`. */
    type: string;
    /** Ne conserver que la première frame (optimisation). */
    preferAnimation?: boolean;
  }

  /** Options d'un appel à `decode()`. */
  interface ImageDecodeOptions {
    /** Index de la frame demandée (0 pour la première). */
    frameIndex?: number;
    /** Autoriser le rendu d'une frame partiellement décodée. */
    completeFramesOnly?: boolean;
  }

  /**
   * Décodeur d'images animées.
   * @experimental Disponible sur Chromium ; absent de Safari/Firefox.
   */
  interface ImageDecoder {
    /** Pistes du fichier ; attendre `tracks.ready` avant lecture. */
    readonly tracks: ImageTrackList;
    /** Résolue quand l'intégralité des données a été décodée. */
    readonly completed: Promise<void>;
    /** Décode une frame donnée. */
    decode(options?: ImageDecodeOptions): Promise<ImageDecodeResult>;
    /** Libère le décodeur. */
    close(): void;
  }

  /** Constructeur global `ImageDecoder` (peut être absent selon le navigateur). */
  const ImageDecoder: {
    prototype: ImageDecoder;
    new (init: ImageDecoderInit): ImageDecoder;
    /** Indique si un type MIME est décodable. */
    isTypeSupported?(type: string): Promise<boolean>;
  };

  /**
   * Lecteur de frames d'une piste `MediaStreamTrack`.
   * @experimental Chromium uniquement (Insertable Streams).
   */
  interface MediaStreamTrackProcessor<T = VideoFrame> {
    /** Flux des frames produites par la piste. */
    readonly readable: ReadableStream<T>;
  }

  /** Constructeur global `MediaStreamTrackProcessor`. */
  const MediaStreamTrackProcessor: {
    prototype: MediaStreamTrackProcessor;
    new (init: { track: MediaStreamTrack; maxBufferSize?: number }): MediaStreamTrackProcessor;
  };

  /** `captureStream()` n'est typé nulle part de façon stable : on l'ajoute ici. */
  interface HTMLMediaElement {
    /** Capture le rendu de l'élément sous forme de `MediaStream`. */
    captureStream?(frameRequestRate?: number): MediaStream;
  }
}

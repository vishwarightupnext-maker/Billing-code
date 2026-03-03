declare module 'react-native-scan-barcode' {
  import { Component } from 'react';
  import { ViewStyle } from 'react-native';

  export interface BarcodeEvent {
    data: string;
    type: string;
  }

  export interface BarcodeScannerProps {
    onBarCodeRead: (event: BarcodeEvent) => void;
    torchMode?: 'on' | 'off';
    cameraType?: 'back' | 'front';
    style?: ViewStyle;
    showViewFinder?: boolean;
    viewFinderBackgroundColor?: string;
    viewFinderBorderColor?: string;
    viewFinderBorderWidth?: number;
    viewFinderBorderLength?: number;
    viewFinderShowLoadingIndicator?: boolean;
    viewFinderHeight?: number;
    viewFinderWidth?: number;
  }

  export default class BarcodeScanner extends Component<BarcodeScannerProps> {}
}

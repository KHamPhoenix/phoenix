package io.github.khamphoenix.phoenix;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Base64;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.LuminanceSource;
import com.google.zxing.MultiFormatReader;
import com.google.zxing.NotFoundException;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.common.GlobalHistogramBinarizer;
import com.google.zxing.common.HybridBinarizer;

import java.util.Arrays;
import java.util.EnumMap;
import java.util.Map;

/** Reads the barcode on a food packet out of one picture from the camera. The picture is looked at and thrown away. */
class Barcode {
    static String read(String dataUrl) {
        try {
            byte[] b = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
            Bitmap p = BitmapFactory.decodeByteArray(b, 0, b.length);
            int w = p.getWidth(), h = p.getHeight();
            int[] px = new int[w * h];
            p.getPixels(px, 0, w, 0, 0, w, h);
            p.recycle();
            return read(px, w, h);
        } catch (Throwable e) { return ""; }
    }

    static String read(int[] px, int w, int h) throws Exception {
        LuminanceSource s = new RGBLuminanceSource(w, h, px);
        Map<DecodeHintType, Object> hints = new EnumMap<DecodeHintType, Object>(DecodeHintType.class);
        hints.put(DecodeHintType.POSSIBLE_FORMATS, Arrays.asList(BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E));
        hints.put(DecodeHintType.TRY_HARDER, Boolean.TRUE);
        MultiFormatReader r = new MultiFormatReader();
        r.setHints(hints);
        try { return r.decodeWithState(new BinaryBitmap(new HybridBinarizer(s))).getText(); } catch (NotFoundException e) { r.reset(); }
        try { return r.decodeWithState(new BinaryBitmap(new GlobalHistogramBinarizer(s))).getText(); } catch (NotFoundException e) { return ""; }   // a softer look helps with glossy packets
    }
}

package com.the034.temple;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import org.json.JSONObject;

/**
 * Keeps the visitor's key encrypted with a secret that never leaves the phone's Android Keystore.
 * src/native.ts is the only user.
 */
@CapacitorPlugin(name = "Vault")
public class VaultPlugin extends Plugin {

    private static final String ALIAS = "lingshan.visitor";
    private static final String CIPHER = "AES/GCM/NoPadding";

    private SharedPreferences file() {
        return getContext().getSharedPreferences("vault", Context.MODE_PRIVATE);
    }

    private SecretKey secret() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        SecretKey known = (SecretKey) store.getKey(ALIAS, null);
        if (known != null) return known;
        KeyGenerator maker = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        maker.init(
            new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build()
        );
        return maker.generateKey();
    }

    @PluginMethod
    public void get(PluginCall call) {
        JSObject out = new JSObject();
        try {
            String data = file().getString("data", null);
            String iv = file().getString("iv", null);
            if (data == null || iv == null) {
                out.put("value", JSONObject.NULL);
            } else {
                Cipher c = Cipher.getInstance(CIPHER);
                c.init(Cipher.DECRYPT_MODE, secret(), new GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)));
                out.put("value", new String(c.doFinal(Base64.decode(data, Base64.NO_WRAP)), StandardCharsets.UTF_8));
            }
            call.resolve(out);
        } catch (Exception e) {
            call.reject("keystore read", e);
        }
    }

    @PluginMethod
    public void set(PluginCall call) {
        String value = call.getString("value");
        if (value == null || value.isEmpty() || value.length() > 200) {
            call.reject("no value");
            return;
        }
        try {
            Cipher c = Cipher.getInstance(CIPHER);
            c.init(Cipher.ENCRYPT_MODE, secret());
            String data = Base64.encodeToString(c.doFinal(value.getBytes(StandardCharsets.UTF_8)), Base64.NO_WRAP);
            boolean kept = file().edit().putString("data", data).putString("iv", Base64.encodeToString(c.getIV(), Base64.NO_WRAP)).commit();
            if (kept) call.resolve();
            else call.reject("not written");
        } catch (Exception e) {
            call.reject("keystore write", e);
        }
    }
}

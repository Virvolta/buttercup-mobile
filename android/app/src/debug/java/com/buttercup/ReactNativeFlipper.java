/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
package com.buttercup;

import android.content.Context;
import com.facebook.react.ReactInstanceManager;

/**
 * Class responsible of loading Flipper inside your React Native application. This is the debug
 * flavor of it.
 *
 * Désactivé volontairement : la libcrypto.so embarquée par
 * react-native-quick-crypto (résolution pickFirst) entre en conflit avec
 * libflipper.so (symbole BIO_s_mem introuvable) → crash FATAL
 * FlipperConnectionThread au démarrage du build debug. Le debug connecté à
 * Metro n'a pas besoin de Flipper (DevSettings/DevSupportManager passent par
 * le socket 8081, pas par Flipper).
 */
public class ReactNativeFlipper {
  public static void initializeFlipper(Context context, ReactInstanceManager reactInstanceManager) {
    // no-op : voir javadoc
  }
}

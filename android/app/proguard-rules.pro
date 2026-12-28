# Add project specific ProGuard rules here.
# Keep NamazSilent native bridge, receivers, and ReactMethod annotations intact.
-keep class com.namazsilent.silent.** { *; }
-keepclassmembers class com.namazsilent.silent.NamazSilentModule {
    @com.facebook.react.bridge.ReactMethod <methods>;
}
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

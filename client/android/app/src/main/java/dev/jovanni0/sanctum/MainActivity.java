package dev.jovanni0.sanctum;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import dev.jovanni0.sanctum.discovery.ServerDiscoveryPlugin;



public class MainActivity extends BridgeActivity
{
    @Override
    public void onCreate(Bundle savedInstanceState)
    {
        registerPlugin(ServerDiscoveryPlugin.class);

        super.onCreate(savedInstanceState);
    }
}